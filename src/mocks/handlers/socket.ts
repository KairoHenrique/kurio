import { ws } from 'msw'
import { toSocketIo } from '@mswjs/socket.io-binding'
import { SOCKET_EVENTS } from '@/domain/api-paths'
import type { NftUpdatedEvent, OrderUpdatedEvent } from '@/domain/events'
import { addEth, normalizeEth, percentOfEth, subEth } from '@/domain/money'
import type { Nft, Order } from '@/domain/schemas'
import { findNft, newId, nowIso, store, updateNft } from '../store'

// MSW strips /socket.io/ before matching — match * and bail on non-Socket.IO (e.g. Vite HMR)
const socketLink = ws.link('*')

function isSocketIoConnection(url: URL | string): boolean {
  try {
    return new URL(url).pathname.startsWith('/socket.io/')
  } catch {
    return false
  }
}

type SocketIoClient = ReturnType<typeof toSocketIo>['client']

interface ConnectedClient {
  io: SocketIoClient
}

const clients = new Set<ConnectedClient>()

// Engine.IO pings — without these the real client drops us
const PING_INTERVAL_MS = 10_000

export const socketHandlers = [
  socketLink.addEventListener('connection', (connection) => {
    if (!isSocketIoConnection(connection.client.url)) {
      connection.server.connect()
      return
    }

    const io = toSocketIo(connection)
    const entry: ConnectedClient = { io: io.client }
    clients.add(entry)

    const pingTimer = setInterval(() => {
      try {
        connection.client.send('2')
      } catch {
        /* connection already closed */
      }
    }, PING_INTERVAL_MS)

    connection.client.addEventListener('close', () => {
      clearInterval(pingTimer)
      clients.delete(entry)
    })
  }),
]

export function connectedClientCount(): number {
  return clients.size
}

function broadcast(event: string, payload: unknown): void {
  for (const { io } of clients) {
    try {
      io.emit(event, payload)
    } catch {
      /* ignore broken connection */
    }
  }
}

/* --------------------------------- emitters ------------------------------- */

export function buildNftUpdatedEvent(nft: Nft, previousPrice: string | null): NftUpdatedEvent {
  return {
    id: newId('evt'),
    type: SOCKET_EVENTS.nftUpdated,
    resourceId: nft.id,
    version: nft.version,
    occurredAt: nowIso(),
    data: { price: nft.price, previousPrice, status: nft.status },
  }
}

export function emitNftUpdated(nft: Nft, previousPrice: string | null = null): NftUpdatedEvent {
  const event = buildNftUpdatedEvent(nft, previousPrice)
  broadcast(SOCKET_EVENTS.nftUpdated, event)
  return event
}

export function emitOrderUpdated(order: Order): OrderUpdatedEvent {
  const event: OrderUpdatedEvent = {
    id: newId('evt'),
    type: SOCKET_EVENTS.orderUpdated,
    resourceId: order.id,
    version: order.version,
    occurredAt: nowIso(),
    data: { status: order.status, txHash: order.txHash, failureReason: order.failureReason },
  }
  broadcast(SOCKET_EVENTS.orderUpdated, event)
  return event
}

/* ---------------------------- scenario triggers --------------------------- */

export function triggerPriceChange(nftId: string, newPrice: string): NftUpdatedEvent | undefined {
  const current = findNft(nftId)
  if (!current) return undefined
  const previous = current.price
  const nft = updateNft(nftId, { price: normalizeEth(newPrice) })
  return nft ? emitNftUpdated(nft, previous) : undefined
}

export function triggerPriceShift(nftId: string, percent: number): NftUpdatedEvent | undefined {
  const current = findNft(nftId)
  if (!current) return undefined
  const delta = percentOfEth(current.price, Math.abs(percent))
  const next = percent >= 0 ? addEth(current.price, delta) : subEth(current.price, delta)
  return triggerPriceChange(nftId, next)
}

export function triggerStatusChange(nftId: string, status: Nft['status']): NftUpdatedEvent | undefined {
  const nft = updateNft(nftId, { status })
  return nft ? emitNftUpdated(nft) : undefined
}

// same event twice — clients must dedupe by id
export function triggerDuplicateEvent(nftId: string, newPrice: string): void {
  const event = triggerPriceChange(nftId, newPrice)
  if (event) broadcast(SOCKET_EVENTS.nftUpdated, event)
}

// newer version first, then older — client should keep the highest version
export function triggerOutOfOrderChange(nftId: string, olderPrice: string, newerPrice: string): void {
  const current = findNft(nftId)
  if (!current) return
  const previous = current.price

  const older = updateNft(nftId, { price: normalizeEth(olderPrice) })
  if (!older) return
  const olderEvent = buildNftUpdatedEvent(older, previous)

  const newer = updateNft(nftId, { price: normalizeEth(newerPrice) })
  if (!newer) return
  const newerEvent = buildNftUpdatedEvent(newer, olderEvent.data.price)

  broadcast(SOCKET_EVENTS.nftUpdated, newerEvent)
  setTimeout(() => broadcast(SOCKET_EVENTS.nftUpdated, olderEvent), 300)
}

export function triggerRandomPriceMove(): NftUpdatedEvent | undefined {
  const pool = store.nfts.filter((n) => n.status === 'available')
  const nft = pool[Math.floor(Math.random() * pool.length)]
  if (!nft) return undefined
  const percent = Math.round((Math.random() * 20 - 10) * 10) / 10 || 5
  return triggerPriceShift(nft.id, percent)
}

let liveTimer: ReturnType<typeof setInterval> | null = null

export function setLiveMarket(enabled: boolean, everyMs = 8_000): void {
  if (liveTimer) clearInterval(liveTimer)
  liveTimer = null
  if (enabled) liveTimer = setInterval(triggerRandomPriceMove, everyMs)
}