import { http, HttpResponse } from 'msw'
import { API_ROUTES, HEADERS } from '@/domain/api-paths'
import {
  AddCartItemInputSchema,
  ApplyCouponInputSchema,
  UpdateCartItemInputSchema,
  type Cart,
} from '@/domain/schemas'
import {
  buildCart,
  couponStatus,
  createCartRecord,
  findNft,
  newId,
  nowIso,
  persist,
  store,
  touchCart,
  type CartRecord,
} from '../store'
import { api, errorResponse, notFound, parseBody, route } from './utils'

function findUserCart(userId: string): CartRecord | undefined {
  return Object.values(store.carts).find((c) => c.userId === userId)
}

// merge guest cart into the user cart on login (skip dupes)
export function mergeGuestCartIntoUser(userId: string, guestCartId: string | null): string {
  const userCart = findUserCart(userId) ?? createCartRecord(userId)
  const guest = guestCartId ? store.carts[guestCartId] : undefined

  if (guest && guest.userId === null && guest.id !== userCart.id) {
    for (const line of guest.items) {
      if (!userCart.items.some((i) => i.nftId === line.nftId)) userCart.items.push(line)
    }
    userCart.couponCode ??= guest.couponCode
    delete store.carts[guest.id]
    touchCart(userCart)
  }
  persist()
  return userCart.id
}

export function resolveCart(userId: string | null, request: Request): CartRecord {
  const headerId = request.headers.get(HEADERS.cartId)

  if (userId) {
    const id = mergeGuestCartIntoUser(userId, headerId)
    return store.carts[id]!
  }

  const existing = headerId ? store.carts[headerId] : undefined
  if (existing && existing.userId === null) return existing

  const created = createCartRecord(null)
  persist()
  return created
}

function cartResponse(record: CartRecord, status = 200): Response {
  const response = HttpResponse.json<Cart>(buildCart(record), { status })
  response.headers.set(HEADERS.cartId, record.id)
  return response
}

export const cartHandlers = [
  http.get(
    api(API_ROUTES.cart.root),
    route({ auth: 'optional' }, ({ userId, request }) => cartResponse(resolveCart(userId, request))),
  ),

  // 201 added, 404 unknown nft, 409 already in cart / unavailable, 422 invalid body.
  http.post(
    api(API_ROUTES.cart.items),
    route({ auth: 'optional' }, async ({ userId, request }) => {
      const parsed = await parseBody(request, AddCartItemInputSchema)
      if ('response' in parsed) return parsed.response

      const nft = findNft(parsed.data.nftId)
      if (!nft) return notFound('NFT')
      if (nft.status !== 'available') {
        return errorResponse(409, 'NFT_UNAVAILABLE', `${nft.name} is no longer available`, {
          details: { nftId: nft.id, status: nft.status },
        })
      }

      const cart = resolveCart(userId, request)
      if (cart.items.some((i) => i.nftId === nft.id)) {
        return errorResponse(409, 'ALREADY_IN_CART', 'This NFT is already in your cart', { details: { nftId: nft.id } })
      }

      cart.items.push({
        id: newId('item'),
        nftId: nft.id,
        quantity: parsed.data.quantity,
        priceAtAdd: nft.price,
        versionAtAdd: nft.version,
        addedAt: nowIso(),
      })
      touchCart(cart)
      return cartResponse(cart, 201)
    }),
  ),

  // 200 updated quantity, 404 unknown item, 422 invalid body.
  http.patch(
    api(API_ROUTES.cart.item),
    route({ auth: 'optional' }, async ({ userId, request, params }) => {
      const parsed = await parseBody(request, UpdateCartItemInputSchema)
      if ('response' in parsed) return parsed.response

      const cart = resolveCart(userId, request)
      const item = cart.items.find((i) => i.id === params.itemId || i.nftId === params.itemId)
      if (!item) return notFound('Cart item')

      const nft = findNft(item.nftId)
      if (!nft || nft.status !== 'available') {
        return errorResponse(409, 'NFT_UNAVAILABLE', 'This NFT is no longer available', {
          details: { nftId: item.nftId },
        })
      }

      item.quantity = parsed.data.quantity
      item.priceAtAdd = nft.price
      item.versionAtAdd = nft.version
      touchCart(cart)
      return cartResponse(cart)
    }),
  ),

  // 200 updated cart, 404 unknown item.
  http.delete(
    api(API_ROUTES.cart.item),
    route({ auth: 'optional' }, ({ userId, request, params }) => {
      const cart = resolveCart(userId, request)
      const index = cart.items.findIndex((i) => i.id === params.itemId || i.nftId === params.itemId)
      if (index === -1) return notFound('Cart item')

      cart.items.splice(index, 1)
      if (cart.items.length === 0) cart.couponCode = null
      touchCart(cart)
      return cartResponse(cart)
    }),
  ),

  // 200 applied, 422 unknown or expired coupon.
  http.post(
    api(API_ROUTES.cart.coupon),
    route({ auth: 'optional' }, async ({ userId, request }) => {
      const parsed = await parseBody(request, ApplyCouponInputSchema)
      if ('response' in parsed) return parsed.response

      const code = parsed.data.code.trim().toUpperCase()
      const status = couponStatus(code)
      if (status === 'unknown') {
        return errorResponse(422, 'COUPON_INVALID', 'This coupon code does not exist', {
          fieldErrors: { code: ['Invalid coupon'] },
        })
      }
      if (status === 'expired') {
        return errorResponse(422, 'COUPON_EXPIRED', 'This coupon has expired', {
          fieldErrors: { code: ['Coupon expired'] },
        })
      }

      const cart = resolveCart(userId, request)
      cart.couponCode = code
      touchCart(cart)
      return cartResponse(cart)
    }),
  ),

  http.delete(
    api(API_ROUTES.cart.coupon),
    route({ auth: 'optional' }, ({ userId, request }) => {
      const cart = resolveCart(userId, request)
      cart.couponCode = null
      touchCart(cart)
      return cartResponse(cart)
    }),
  ),
]
