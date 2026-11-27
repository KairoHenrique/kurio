import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type { Nft } from '@/domain/schemas'
import { Button } from '@/shared/ui/button'
import { DemoWatermark } from '@/shared/ui/DemoWatermark'
import { EthPrice } from '@/shared/ui/eth-price'
import { Skeleton } from '@/shared/ui/skeleton'
import { RARITY_LABEL } from '../NftCard'

export function Hero({ featured, loading }: { featured?: Nft; loading: boolean }) {
  return (
    <section className="hero-glow relative overflow-hidden border-b border-border">
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-20">
        <div className="grid content-center gap-5">
          <p className="text-xs tracking-wide text-muted-foreground">Bem-vindo à Kurio</p>
          <h1 className="text-4xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.25rem]">
            Seja dono do futuro da arte digital
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Descubra NFTs de criadores emergentes e estabelecidos. Colecione, negocie e acompanhe preços ao vivo.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="rounded-md px-8">
              <Link to="/mercado">
                Explorar
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="mt-2 flex items-center gap-2" aria-hidden="true">
            <span className="size-2 rounded-full bg-accent" />
            <span className="size-2 rounded-full bg-accent/35" />
            <span className="size-2 rounded-full bg-accent/35" />
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          {loading || !featured ? (
            <Skeleton className="aspect-square w-full rounded-2xl" />
          ) : (
            <Link
              to="/nfts/$nftId"
              params={{ nftId: featured.id }}
              className="group relative block overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/40"
              aria-label={`Ver ${featured.name}`}
            >
              <img src={featured.image} alt={featured.name} className="aspect-square w-full object-cover" />
              <DemoWatermark />
              <div className="absolute inset-x-0 bottom-0 z-[2] flex items-end justify-between gap-3 bg-gradient-to-t from-background via-background/75 to-transparent p-5 pt-16">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-widest text-accent">
                    Em destaque · {RARITY_LABEL[featured.rarity]}
                  </p>
                  <p className="truncate text-sm font-bold">{featured.name}</p>
                </div>
                <EthPrice value={featured.price} className="shrink-0 text-sm font-bold text-accent" />
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
