import { Link } from '@tanstack/react-router'
import { Heart } from 'lucide-react'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Button } from '@/shared/ui/button'
import { EmptyState, ErrorState } from '@/shared/ui/state'
import { NftCard, NftCardSkeleton } from '@/features/catalog/NftCard'
import { useFavorites } from './api'

export function FavoritesPage() {
  usePageTitle('Favoritos')
  const favorites = useFavorites()

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <p className="text-[10px] uppercase tracking-widest text-accent">Sua lista</p>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold uppercase tracking-tight">
          <Heart className="size-7 text-accent" /> Favoritos
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          NFTs que você salvou para acompanhar depois.
        </p>
      </header>

      {favorites.isError ? (
        <ErrorState error={favorites.error} onRetry={() => void favorites.refetch()} />
      ) : favorites.isPending ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <NftCardSkeleton key={i} />
          ))}
        </div>
      ) : !favorites.data?.items.length ? (
        <EmptyState
          title="Nenhum favorito ainda"
          description="Toque no coração nos cards para montar sua lista."
          action={
            <Button asChild>
              <Link to="/mercado">
                Explorar NFTs
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {favorites.data.items.map((item) => (
            <NftCard key={item.id} nft={item.nft} />
          ))}
        </div>
      )}
    </div>
  )
}
