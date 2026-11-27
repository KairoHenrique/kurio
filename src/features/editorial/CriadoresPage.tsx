import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useNfts } from '@/features/catalog/api'
import { NETWORK_LABEL } from '@/features/catalog/NftCard'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState, ErrorState } from '@/shared/ui/state'

export function CriadoresPage() {
  usePageTitle('Criadores')
  const list = useNfts({ sort: 'recent', pageSize: 48 })

  const creators = useMemo(() => {
    const items = list.data?.items ?? []
    const map = new Map<
      string,
      { name: string; collectionId: string; collectionName: string; count: number; image: string; networks: Set<string> }
    >()
    for (const nft of items) {
      const key = nft.creator
      const current = map.get(key)
      if (current) {
        current.count += 1
        current.networks.add(nft.network)
      } else {
        map.set(key, {
          name: nft.creator,
          collectionId: nft.collection.id,
          collectionName: nft.collection.name,
          count: 1,
          image: nft.image,
          networks: new Set([nft.network]),
        })
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count)
  }, [list.data])

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <p className="text-[10px] uppercase tracking-widest text-accent">Comunidade</p>
        <h1 className="text-3xl font-extrabold uppercase tracking-tight">Criadores</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Estúdios e artistas com obras listadas no mercado Kurio. Explore a coleção de cada um no catálogo.
        </p>
      </header>

      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : creators.length === 0 ? (
        <EmptyState title="Nenhum criador" description="O catálogo ainda não tem criadores listados." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator) => (
            <article
              key={creator.name}
              className="grid gap-4 overflow-hidden rounded-xl border border-border bg-surface p-5"
            >
              <div className="flex items-center gap-4">
                <img
                  src={creator.image}
                  alt=""
                  className="size-16 rounded-lg object-cover"
                  loading="lazy"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-extrabold uppercase tracking-tight">{creator.name}</h2>
                  <p className="text-xs text-muted-foreground">{creator.collectionName}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  {creator.count} {creator.count === 1 ? 'obra' : 'obras'}
                </Badge>
                {[...creator.networks].map((network) => (
                  <Badge key={network} variant="outline">
                    {NETWORK_LABEL[network as keyof typeof NETWORK_LABEL] ?? network}
                  </Badge>
                ))}
              </div>
              <Button asChild variant="outline" size="sm" className="w-fit">
                <Link to="/mercado" search={{ collection: creator.collectionId }}>
                  Ver no mercado
                </Link>
              </Button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
