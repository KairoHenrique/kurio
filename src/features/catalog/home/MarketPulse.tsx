import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import { ArrowRight, Flame, Sparkles } from 'lucide-react'
import { useNfts } from '@/features/catalog/api'
import { NftCard, NftCardSkeleton } from '@/features/catalog/NftCard'
import { DemoWatermark } from '@/shared/ui/DemoWatermark'
import { EthPrice } from '@/shared/ui/eth-price'
import { Button } from '@/shared/ui/button'
import { EmptyState, ErrorState } from '@/shared/ui/state'

/** Compact market overview for the home page. */
export function MarketPulse() {
  const list = useNfts({ sort: 'recent', pageSize: 48 }, { keepPrevious: false })

  const { trending, collections } = useMemo(() => {
    const items = list.data?.items ?? []
    const listed = items.filter((n) => n.status !== 'sold')
    const trending = [...listed]
      .sort((a, b) => b.likes - a.likes || a.name.localeCompare(b.name))
      .slice(0, 3)

    const map = new Map<string, { id: string; name: string; count: number; image: string; floor?: string }>()
    for (const nft of listed) {
      const current = map.get(nft.collection.id)
      if (current) {
        current.count += 1
        if (current.floor == null || Number(nft.price) < Number(current.floor)) current.floor = nft.price
      } else {
        map.set(nft.collection.id, {
          id: nft.collection.id,
          name: nft.collection.name,
          count: 1,
          image: nft.image,
          floor: nft.price,
        })
      }
    }
    const collections = [...map.values()].sort((a, b) => b.count - a.count).slice(0, 4)
    return { trending, collections }
  }, [list.data])

  if (list.isError) {
    return <ErrorState error={list.error} onRetry={() => void list.refetch()} />
  }

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-accent">Ao vivo</p>
          <h2 className="text-2xl font-extrabold uppercase tracking-tight">No mercado agora</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">Um resumo do que está rolando. O catálogo completo fica em Mercado.</p>
        </div>
        <Button asChild size="sm">
          <Link to="/mercado">
            Ver mercado <ArrowRight />
          </Link>
        </Button>
      </div>

      <section aria-labelledby="home-colecoes" className="grid gap-4">
        <div className="flex items-center gap-2">
          <Sparkles className="size-3.5 text-accent" />
          <h3 id="home-colecoes" className="text-sm font-bold uppercase tracking-wider">
            Coleções
          </h3>
        </div>
        {list.isPending ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-surface-2" />
            ))}
          </div>
        ) : collections.length === 0 ? (
          <EmptyState title="Sem coleções" description="Nada listado no momento." />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {collections.map((collection) => (
              <Link
                key={collection.id}
                to="/mercado"
                search={{ collection: collection.id }}
                className="group overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-accent/50"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
                  <img
                    src={collection.image}
                    alt=""
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <DemoWatermark />
                </div>
                <div className="grid gap-0.5 p-3">
                  <h4 className="truncate text-xs font-bold">{collection.name}</h4>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>{collection.count} NFTs</span>
                    {collection.floor && <EthPrice value={collection.floor} className="font-semibold text-accent" />}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="home-alta" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="size-3.5 text-accent" />
            <h3 id="home-alta" className="text-sm font-bold uppercase tracking-wider">
              Em alta
            </h3>
          </div>
          <Link
            to="/mercado"
            search={{ tab: 'em-alta' }}
            className="text-[11px] font-semibold uppercase tracking-widest text-accent hover:underline"
          >
            Ver mais
          </Link>
        </div>
        {list.isPending ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <NftCardSkeleton key={i} />
            ))}
          </div>
        ) : trending.length === 0 ? (
          <EmptyState title="Nada em alta" description="Sem NFTs disponíveis." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {trending.map((nft) => (
              <NftCard key={nft.id} nft={nft} showLikes />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
