import { http, HttpResponse } from 'msw'
import { API_ROUTES, HEADERS } from '@/domain/api-paths'
import { addEth, gtEth, mulEth, percentOfEth, subEth, sumEth } from '@/domain/money'
import {
  CreateOrderInputSchema,
  type Order,
  type OrderListResponse,
  type Quote,
  type QuoteItem,
} from '@/domain/schemas'
import { buildCart, findNft, getWallets, newId, nowIso, persist, store, touchCart, updateNft } from '../store'
import { resolveCart } from './cart'
import { emitNftUpdated, emitOrderUpdated, triggerPriceShift } from './socket'
import { api, errorResponse, notFound, parseBody, route } from './utils'

const QUOTE_TTL_MS = 2 * 60 * 1000
const SERVICE_FEE_PERCENT = 2.5
const NETWORK_FEE_PER_ITEM = '0.002'

/* ------------------------------ order lifecycle --------------------------- */

const PROCESSING_AFTER_MS = 1_500
const COMPLETED_AFTER_MS = 4_000

function advanceOrder(orderId: string, status: Order['status']): void {
  const order = store.orders.find((o) => o.id === orderId)
  if (!order || order.status === 'completed' || order.status === 'failed' || order.status === 'cancelled') return

  order.status = status
  order.version += 1
  order.updatedAt = nowIso()
  if (status === 'completed') {
    order.txHash = `0x${newId('tx').replace(/[^a-z0-9]/gi, '').padEnd(64, '0').slice(0, 64)}`
  }
  persist()
  emitOrderUpdated(order)
}

function scheduleOrderProgress(order: Order): void {
  const age = Date.now() - Date.parse(order.createdAt)
  if (order.status === 'pending') {
    setTimeout(() => advanceOrder(order.id, 'processing'), Math.max(0, PROCESSING_AFTER_MS - age))
  }
  if (order.status === 'pending' || order.status === 'processing') {
    setTimeout(() => advanceOrder(order.id, 'completed'), Math.max(0, COMPLETED_AFTER_MS - age))
  }
}

// pick up mid-flight orders left in localStorage after a reload
export function resumePendingOrders(): void {
  for (const order of store.orders) scheduleOrderProgress(order)
}

/* ----------------------------------- quote -------------------------------- */

function sameOrder(order: Order): Response {
  return HttpResponse.json(order, { status: 200 })
}

export const orderHandlers = [
  // 201 quote, 409 unavailable nft, 422 empty cart / expired coupon.
  http.post(
    api(API_ROUTES.orders.quote),
    route({ auth: 'required' }, ({ userId, request }) => {
      const record = resolveCart(userId, request)
      const cart = buildCart(record)

      if (cart.items.length === 0) return errorResponse(422, 'CART_EMPTY', 'Your cart is empty')

      const unavailable = cart.items.filter((i) => !i.available)
      if (unavailable.length > 0) {
        return errorResponse(409, 'NFT_UNAVAILABLE', 'Some items are no longer available', {
          details: { nftIds: unavailable.map((i) => i.nftId) },
        })
      }

      if (cart.coupon && !cart.coupon.valid) {
        return errorResponse(422, 'COUPON_EXPIRED', `Coupon ${cart.coupon.code} has expired`, {
          fieldErrors: { code: ['Coupon expired'] },
        })
      }

      const items: QuoteItem[] = cart.items.map((i) => ({
        nftId: i.nftId,
        name: i.nft.name,
        image: i.nft.image,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
        nftVersion: i.nft.version,
      }))

      const taxable = subEth(cart.subtotal, cart.discount)
      const serviceFee = percentOfEth(taxable, SERVICE_FEE_PERCENT)
      const networkFee = mulEth(NETWORK_FEE_PER_ITEM, items.length)
      const now = Date.now()

      const quote: Quote = {
        id: newId('quote'),
        cartId: cart.id,
        items,
        couponCode: cart.coupon?.code ?? null,
        subtotal: cart.subtotal,
        discount: cart.discount,
        networkFee,
        serviceFee,
        total: addEth(taxable, serviceFee, networkFee),
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + QUOTE_TTL_MS).toISOString(),
      }
      store.quotes[quote.id] = { ...quote, userId: userId! }
      persist()
      return HttpResponse.json(quote, { status: 201 })
    }),
  ),

  http.get(
    api(API_ROUTES.orders.list),
    route({ auth: 'required' }, ({ userId }) => {
      const items = store.orders
        .filter((o) => o.userId === userId)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      return HttpResponse.json<OrderListResponse>({ items })
    }),
  ),

  http.get(
    api(API_ROUTES.orders.detail),
    route({ auth: 'required' }, ({ userId, params }) => {
      const order = store.orders.find((o) => o.id === params.id && o.userId === userId)
      return order ? HttpResponse.json(order) : notFound('Order')
    }),
  ),

  // Idempotency-Key: same key → 200 replay instead of buying twice
  // 201 created, 200 replay, 404 quote/wallet, 409 expired/price/unavailable, 422 funds/payment
  http.post(
    api(API_ROUTES.orders.list),
    route({ auth: 'required' }, async ({ userId, request }) => {
      const idempotencyKey = request.headers.get(HEADERS.idempotencyKey)
      if (idempotencyKey) {
        const existingId = store.idempotency[`${userId}:${idempotencyKey}`]
        const existing = existingId ? store.orders.find((o) => o.id === existingId) : undefined
        if (existing) return sameOrder(existing)
      }

      const parsed = await parseBody(request, CreateOrderInputSchema)
      if ('response' in parsed) return parsed.response
      const { quoteId, walletId } = parsed.data

      const quote = store.quotes[quoteId]
      if (!quote || quote.userId !== userId) return notFound('Quote')

      // one-shot price bump before placing the order
      if (store.conditions.priceChangeOnCheckout) {
        store.conditions.priceChangeOnCheckout = false
        const first = quote.items[0]
        if (first) triggerPriceShift(first.nftId, 10)
        persist()
      }

      if (Date.parse(quote.expiresAt) < Date.now()) {
        return errorResponse(409, 'QUOTE_EXPIRED', 'This quote has expired, please review your cart again')
      }

      const changed: Array<{ nftId: string; previousPrice: string; currentPrice: string }> = []
      const unavailable: string[] = []
      for (const item of quote.items) {
        const nft = findNft(item.nftId)
        if (!nft || nft.status !== 'available') {
          unavailable.push(item.nftId)
        } else if (nft.version !== item.nftVersion) {
          changed.push({ nftId: nft.id, previousPrice: item.unitPrice, currentPrice: nft.price })
        }
      }
      if (unavailable.length > 0) {
        return errorResponse(409, 'NFT_UNAVAILABLE', 'Some items are no longer available', {
          details: { nftIds: unavailable },
        })
      }
      if (changed.length > 0) {
        return errorResponse(409, 'PRICE_CHANGED', 'Prices changed since your quote. Review and try again', {
          details: { changes: changed },
        })
      }

      const wallet = getWallets(userId!).find((w) => w.id === walletId)
      if (!wallet) return notFound('Wallet')

      if (store.conditions.paymentFail) {
        return errorResponse(422, 'PAYMENT_FAILED', 'Payment was declined by the network. Try again later')
      }
      if (gtEth(quote.total, wallet.balance)) {
        return errorResponse(422, 'INSUFFICIENT_FUNDS', 'Insufficient wallet balance', {
          details: { required: quote.total, balance: wallet.balance },
        })
      }

      wallet.balance = subEth(wallet.balance, quote.total)

      const timestamp = nowIso()
      const order: Order = {
        id: newId('order'),
        userId: userId!,
        quoteId: quote.id,
        walletId: wallet.id,
        status: 'pending',
        items: quote.items.map((i) => ({
          nftId: i.nftId,
          name: i.name,
          image: i.image,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          lineTotal: i.lineTotal,
        })),
        couponCode: quote.couponCode,
        subtotal: sumEth(quote.items.map((i) => i.lineTotal)),
        discount: quote.discount,
        networkFee: quote.networkFee,
        serviceFee: quote.serviceFee,
        total: quote.total,
        txHash: null,
        failureReason: null,
        version: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      store.orders.push(order)
      if (idempotencyKey) store.idempotency[`${userId}:${idempotencyKey}`] = order.id

      for (const item of quote.items) {
        const sold = updateNft(item.nftId, { status: 'sold' })
        if (sold) emitNftUpdated(sold, item.unitPrice)
      }

      const cart = store.carts[quote.cartId]
      if (cart) {
        cart.items = cart.items.filter((line) => !quote.items.some((q) => q.nftId === line.nftId))
        if (cart.items.length === 0) cart.couponCode = null
        touchCart(cart)
      }
      delete store.quotes[quote.id]
      persist()

      scheduleOrderProgress(order)
      return HttpResponse.json(order, { status: 201 })
    }),
  ),
]