import { useEffect } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { NftUpdatedEventSchema, OrderUpdatedEventSchema, type NftUpdatedEvent, type OrderUpdatedEvent } from '@/domain/events'
import { formatEth } from '@/domain/money'
import type { Cart, FavoriteListResponse, Nft, NftListResponse, Order } from '@/domain/schemas'
import { useSession } from '@/features/auth/api'
import { cartKeys } from '@/features/cart/api'
import { catalogKeys } from '@/features/catalog/api'
import { favoritesKeys } from '@/features/favorites/api'
import { orderKeys } from '@/features/checkout/api'
import { connectSocket } from '@/shared/api/socket'

const SEEN_LIMIT = 300

// ignore stale / out-of-order events
function patchNft(nft: Nft, event: NftUpdatedEvent): Nft {
  if (event.version <= nft.version) return nft
  return {
    ...nft,
    price: event.data.price,
    status: event.data.status,
    version: event.version,
    updatedAt: event.occurredAt,
  }
}

export function applyNftUpdated(queryClient: QueryClient, event: NftUpdatedEvent): void {
  const id = event.resourceId

  queryClient.setQueryData<Nft>(catalogKeys.detail(id), (old) => (old ? patchNft(old, event) : old))

  queryClient.setQueriesData<NftListResponse>({ queryKey: ['nfts', 'list'] }, (old) =>
    old ? { ...old, items: old.items.map((n) => (n.id === id ? patchNft(n, event) : n)) } : old,
  )

  queryClient.setQueryData<FavoriteListResponse>(favoritesKeys.all, (old) =>
    old
      ? { items: old.items.map((f) => (f.nftId === id ? { ...f, nft: patchNft(f.nft, event) } : f)) }
      : old,
  )

  // cart totals are server-side — refetch if this NFT is in the cart
  const cart = queryClient.getQueryData<Cart>(cartKeys.all)
  const line = cart?.items.find((i) => i.nftId === id)
  if (line && event.version > line.nft.version) {
    void queryClient.invalidateQueries({ queryKey: cartKeys.all })
    if (event.data.status !== 'available') {
      toast.warning(`${line.nft.name} não está mais disponível.`)
    } else if (event.data.previousPrice && event.data.previousPrice !== event.data.price) {
      toast.info(`${line.nft.name}: preço atualizado para ${formatEth(event.data.price)}.`)
    }
  }
}

export function applyOrderUpdated(queryClient: QueryClient, event: OrderUpdatedEvent): void {
  let changed = false
  queryClient.setQueryData<Order>(orderKeys.detail(event.resourceId), (old) => {
    if (!old || event.version <= old.version) return old
    changed = true
    return {
      ...old,
      status: event.data.status,
      txHash: event.data.txHash,
      failureReason: event.data.failureReason,
      version: event.version,
      updatedAt: event.occurredAt,
    }
  })
  if (!changed) return
  if (event.data.status === 'completed') toast.success('Pedido concluído! Seus NFTs já são seus.')
  if (event.data.status === 'failed') toast.error('O pedido falhou.')
}

export function RealtimeProvider() {
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const userId = session?.user.id

  useEffect(() => {
    // guests connect too (nft.updated is public); token only gates order.updated
    let disposed = false
    const seen = new Set<string>()
    let cleanup: (() => void) | undefined

    const isDuplicate = (id: string) => {
      if (seen.has(id)) return true
      seen.add(id)
      if (seen.size > SEEN_LIMIT) seen.delete(seen.values().next().value as string)
      return false
    }

    connectSocket()
      .then((socket) => {
        if (disposed) return

        const onNft = (payload: unknown) => {
          const parsed = NftUpdatedEventSchema.safeParse(payload)
          if (!parsed.success || isDuplicate(parsed.data.id)) return
          applyNftUpdated(queryClient, parsed.data)
        }
        const onOrder = (payload: unknown) => {
          const parsed = OrderUpdatedEventSchema.safeParse(payload)
          if (!parsed.success || isDuplicate(parsed.data.id)) return
          applyOrderUpdated(queryClient, parsed.data)
        }
        // after reconnect we may have missed events
        let firstConnect = true
        const onConnect = () => {
          if (firstConnect) {
            firstConnect = false
            return
          }
          void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
          void queryClient.invalidateQueries({ queryKey: ['nft'] })
        }

        socket.on('nft.updated', onNft)
        socket.on('order.updated', onOrder)
        socket.on('connect', onConnect)
        cleanup = () => {
          socket.off('nft.updated', onNft)
          socket.off('order.updated', onOrder)
          socket.off('connect', onConnect)
        }
      })
      .catch(() => {
        /* realtime is an enhancement: the app keeps working through HTTP */
      })

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [userId, queryClient])

  return null
}
