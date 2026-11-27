import { Heart } from 'lucide-react'
import { toast } from 'sonner'
import type { Nft } from '@/domain/schemas'
import { useSession } from '@/features/auth/api'
import { useAuthDialog } from '@/features/auth/use-auth-dialog'
import { cn } from '@/shared/lib/cn'
import { errorMessage } from '@/shared/lib/errors'
import { Button } from '@/shared/ui/button'
import { useFavorites, useToggleFavorite } from './api'

export function useFavoriteState(nftId: string) {
  const { data } = useFavorites()
  return !!data?.items.some((f) => f.nftId === nftId)
}

export function useFavoriteToggle(nft: Nft) {
  const { data: session } = useSession()
  const { open } = useAuthDialog()
  const toggle = useToggleFavorite()
  const isFavorite = useFavoriteState(nft.id)

  const onToggle = () => {
    if (!session) {
      toast.info('Entre para favoritar NFTs.')
      open('login')
      return
    }
    const favorite = !isFavorite
    toggle.mutate(
      { nft, favorite },
      {
        onSuccess: () => toast.success(favorite ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.'),
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  return { isFavorite, onToggle }
}

export function FavoriteIconButton({ nft, className }: { nft: Nft; className?: string }) {
  const { isFavorite, onToggle } = useFavoriteToggle(nft)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onToggle()
      }}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Remover ${nft.name} dos favoritos` : `Favoritar ${nft.name}`}
      className={cn(
        'grid size-8 place-items-center rounded-full border border-border-strong bg-background/70 text-foreground backdrop-blur transition-colors hover:border-accent hover:text-accent',
        isFavorite && 'border-accent text-accent',
        className,
      )}
    >
      <Heart className={cn('size-4', isFavorite && 'fill-accent')} />
    </button>
  )
}

export function FavoriteButton({ nft, className }: { nft: Nft; className?: string }) {
  const { isFavorite, onToggle } = useFavoriteToggle(nft)
  return (
    <Button variant="outline" size="lg" onClick={onToggle} aria-pressed={isFavorite} className={className}>
      <Heart className={cn(isFavorite && 'fill-accent')} />
      {isFavorite ? 'Favoritado' : 'Favoritar'}
    </Button>
  )
}
