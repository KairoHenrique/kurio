import { Link } from '@tanstack/react-router'
import { Heart, ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'
import type { Nft, NftRarity } from '@/domain/schemas'
import { useAddToCart, useCart } from '@/features/cart/api'
import { FavoriteIconButton } from '@/features/favorites/FavoriteButton'
import { isApiError } from '@/shared/api/http'
import { cn } from '@/shared/lib/cn'
import { errorMessage } from '@/shared/lib/errors'
import { Badge } from '@/shared/ui/badge'
import { DemoWatermark } from '@/shared/ui/DemoWatermark'
import { EthPrice } from '@/shared/ui/eth-price'
import { Skeleton } from '@/shared/ui/skeleton'

export const NETWORK_LABEL = { ethereum: 'Ethereum', polygon: 'Polygon', solana: 'Solana' } as const

export const RARITY_LABEL: Record<NftRarity, string> = {
  common: 'Comum',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Lendário',
}

const RARITY_VARIANT: Record<NftRarity, 'common' | 'rare' | 'epic' | 'legendary'> = {
  common: 'common',
  rare: 'rare',
  epic: 'epic',
  legendary: 'legendary',
}

export function RarityBadge({ rarity }: { rarity: NftRarity }) {
  return <Badge variant={RARITY_VARIANT[rarity]}>{RARITY_LABEL[rarity]}</Badge>
}

export function NftStatusBadge({ status }: { status: Nft['status'] }) {
  if (status === 'available') return null
  return (
    <Badge variant={status === 'sold' ? 'destructive' : 'warning'}>
      {status === 'sold' ? 'Vendido' : 'Reservado'}
    </Badge>
  )
}

export function useQuickAdd(nft: Nft) {
  const add = useAddToCart()
  const { data: cart } = useCart()
  const inCart = !!cart?.items.some((i) => i.nftId === nft.id)

  const onAdd = () => {
    if (nft.status !== 'available') {
      toast.warning(
        nft.status === 'reserved'
          ? `${nft.name} está reservado e não pode ser adicionado agora.`
          : `${nft.name} já foi vendido.`,
      )
      return
    }
    if (inCart) {
      toast.info('Este NFT já está no seu carrinho.')
      return
    }
    add.mutate(
      { nftId: nft.id, quantity: 1 },
      {
        onSuccess: () => toast.success(`${nft.name} adicionado ao carrinho.`),
        onError: (error) => {
          if (isApiError(error) && error.code === 'ALREADY_IN_CART') toast.info(errorMessage(error))
          else toast.error(errorMessage(error))
        },
      },
    )
  }

  return { onAdd, inCart, isPending: add.isPending, unavailable: nft.status !== 'available' }
}

export function NftCard({
  nft,
  className,
  showLikes = false,
}: {
  nft: Nft
  className?: string
  showLikes?: boolean
}) {
  const { onAdd, inCart, isPending, unavailable } = useQuickAdd(nft)

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-all hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-lg hover:shadow-accent/5',
        className,
      )}
    >
      <Link to="/nfts/$nftId" params={{ nftId: nft.id }} className="block" aria-label={`Ver ${nft.name}`}>
        <div className="relative aspect-square overflow-hidden bg-surface-2">
          <img
            src={nft.image}
            alt={nft.name}
            loading="lazy"
            className={cn(
              'size-full object-cover transition-transform duration-500 group-hover:scale-105',
              unavailable && 'opacity-60 grayscale-[40%]',
            )}
          />
          <DemoWatermark />
          <div className="absolute left-2.5 top-2.5 z-[2] flex flex-wrap gap-1">
            <RarityBadge rarity={nft.rarity} />
            <NftStatusBadge status={nft.status} />
          </div>
        </div>
      </Link>

      <FavoriteIconButton nft={nft} className="absolute right-2.5 top-2.5 z-[2]" />

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">
            <Link to="/nfts/$nftId" params={{ nftId: nft.id }} className="hover:text-accent">
              {nft.name}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-[10px] uppercase tracking-widest text-muted-foreground">
            {nft.collection.name}
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="grid gap-0.5">
            <EthPrice value={nft.price} className="text-sm font-bold text-accent" />
            {showLikes && (
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                <Heart className="size-3 fill-accent/80 text-accent" />
                {nft.likes.toLocaleString('pt-BR')}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onAdd()
            }}
            disabled={isPending || unavailable}
            title={unavailable ? 'Indisponível' : inCart ? 'Já no carrinho' : 'Adicionar ao carrinho'}
            aria-label={
              unavailable
                ? `${nft.name} indisponível`
                : inCart
                  ? `${nft.name} já está no carrinho`
                  : `Adicionar ${nft.name} ao carrinho`
            }
            className={cn(
              'grid size-9 place-items-center rounded-md border border-accent/60 text-accent transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-40',
              inCart && 'bg-accent-soft',
            )}
          >
            <ShoppingCart className="size-4" />
          </button>
        </div>
      </div>
    </article>
  )
}

export function NftCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <Skeleton className="aspect-square rounded-none" />
      <div className="grid gap-3 p-4">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    </div>
  )
}
