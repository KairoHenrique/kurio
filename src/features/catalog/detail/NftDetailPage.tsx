import { useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Copy, Minus, Plus, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Nft } from '@/domain/schemas'
import { formatEth, mulEth } from '@/domain/money'
import { useAddToCart, useCart, useUpdateCartItem } from '@/features/cart/api'
import { FavoriteButton } from '@/features/favorites/FavoriteButton'
import { isApiError } from '@/shared/api/http'
import { cn } from '@/shared/lib/cn'
import { errorMessage } from '@/shared/lib/errors'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { DemoWatermark } from '@/shared/ui/DemoWatermark'
import { EthPrice } from '@/shared/ui/eth-price'
import { Rating } from '@/shared/ui/rating'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState, ErrorState } from '@/shared/ui/state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { useNft, useNfts } from '../api'
import { NETWORK_LABEL, NftCard, NftCardSkeleton, NftStatusBadge, RarityBadge } from '../NftCard'

const MAX_QUANTITY = 5

// API has no reviews — fake a rating from likes
function ratingOf(nft: Nft): number {
  return Math.min(5, 3.5 + nft.likes / 400)
}

// one image per NFT; thumbs are just CSS crops
const THUMBS = [
  { label: 'Obra completa', className: 'object-cover' },
  { label: 'Detalhe superior esquerdo', className: 'scale-[1.8] object-cover [transform-origin:15%_15%]' },
  { label: 'Detalhe central', className: 'scale-[1.8] object-cover [transform-origin:50%_50%]' },
  { label: 'Detalhe inferior direito', className: 'scale-[1.8] object-cover [transform-origin:85%_85%]' },
] as const

function Breadcrumbs({ nft }: { nft: Nft }) {
  return (
    <nav aria-label="Você está em" className="text-[11px] uppercase tracking-widest text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link to="/mercado" className="hover:text-accent">
            Mercado
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <Link to="/mercado" search={{ collection: nft.collection.id }} className="hover:text-accent">
            {nft.collection.name}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="text-foreground">
          {nft.name}
        </li>
      </ol>
    </nav>
  )
}

function Gallery({ nft }: { nft: Nft }) {
  const [active, setActive] = useState(0)
  const current = THUMBS[active] ?? THUMBS[0]

  return (
    <div className="grid gap-3">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-2">
        <img
          src={nft.image}
          alt={`${nft.name} — ${current.label}`}
          className={cn('size-full transition-transform duration-500', current.className)}
        />
        <DemoWatermark />
        <div className="absolute left-3 top-3 z-[2] flex gap-1.5">
          <RarityBadge rarity={nft.rarity} />
          <NftStatusBadge status={nft.status} />
        </div>
      </div>
      <ul className="grid grid-cols-4 gap-3" aria-label="Miniaturas">
        {THUMBS.map((thumb, index) => (
          <li key={thumb.label}>
            <button
              type="button"
              onClick={() => setActive(index)}
              aria-label={thumb.label}
              aria-current={index === active ? 'true' : undefined}
              className={cn(
                'block aspect-square w-full overflow-hidden rounded-md border bg-surface-2 transition-colors',
                index === active ? 'border-accent' : 'border-border hover:border-border-strong',
              )}
            >
              <img src={nft.image} alt="" loading="lazy" className={cn('size-full', thumb.className)} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function QuantityStepper({
  value,
  onChange,
  disabled,
}: {
  value: number
  onChange: (next: number) => void
  disabled?: boolean
}) {
  return (
    <div className="inline-flex items-center rounded-md border border-border-strong" role="group" aria-label="Quantidade">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Diminuir quantidade"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus />
      </Button>
      <span className="min-w-10 text-center text-sm font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Aumentar quantidade"
        disabled={disabled || value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
      >
        <Plus />
      </Button>
    </div>
  )
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5 rounded-md border border-border bg-surface px-3 py-2.5">
      <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="truncate text-xs font-semibold">{value}</dd>
    </div>
  )
}

function Purchase({ nft }: { nft: Nft }) {
  const navigate = useNavigate()
  const { data: cart } = useCart()
  const add = useAddToCart()
  const update = useUpdateCartItem()
  const [quantity, setQuantity] = useState(1)

  const line = cart?.items.find((i) => i.nftId === nft.id)
  const unavailable = nft.status !== 'available'
  const busy = add.isPending || update.isPending

  const addToCart = (onDone?: () => void) => {
    const done = () => onDone?.()
    const fail = (error: unknown) => toast.error(errorMessage(error))

    if (!line) {
      add.mutate(
        { nftId: nft.id, quantity },
        {
          onSuccess: () => {
            toast.success(`${nft.name} adicionado ao carrinho.`)
            done()
          },
          onError: (error) => {
            // raced with another tab — already in cart, carry on
            if (isApiError(error) && error.code === 'ALREADY_IN_CART') done()
            else fail(error)
          },
        },
      )
      return
    }
    if (line.quantity === quantity) {
      toast.info('Este NFT já está no seu carrinho.')
      done()
      return
    }
    update.mutate(
      { itemId: line.id, nftId: nft.id, quantity },
      {
        onSuccess: () => {
          toast.success('Quantidade atualizada no carrinho.')
          done()
        },
        onError: fail,
      },
    )
  }

  const buyNow = () => addToCart(() => void navigate({ to: '/checkout' }))
  const total = mulEth(nft.price, quantity)

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <QuantityStepper value={quantity} onChange={setQuantity} disabled={unavailable || busy} />
        <p className="text-xs text-muted-foreground">
          Total: <span className="font-bold text-foreground">{formatEth(total)}</span>
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button size="lg" onClick={buyNow} disabled={unavailable || busy}>
          {unavailable ? 'Indisponível' : 'Comprar'}
        </Button>
        <FavoriteButton nft={nft} />
      </div>
      <Button variant="secondary" onClick={() => addToCart()} disabled={unavailable || busy}>
        {line ? 'Atualizar carrinho' : 'Adicionar ao carrinho'}
      </Button>
    </div>
  )
}

function ShareRow() {
  const soon = () => toast.info('Compartilhamento em breve')
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[10px] uppercase tracking-widest text-muted-foreground">Compartilhar</span>
      <Button variant="secondary" size="sm" onClick={soon}>
        <Copy /> Copiar link
      </Button>
      <Button variant="secondary" size="sm" onClick={soon}>
        <Share2 /> Redes sociais
      </Button>
    </div>
  )
}

function DetailTabs({ nft }: { nft: Nft }) {
  return (
    <Tabs defaultValue="detalhes" className="mt-12">
      <TabsList aria-label="Informações do NFT">
        <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
        <TabsTrigger value="avaliacoes">Avaliações</TabsTrigger>
      </TabsList>
      <TabsContent value="detalhes">
        <div className="grid gap-6 rounded-lg border border-border bg-surface p-6 md:grid-cols-2">
          <div className="grid content-start gap-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-accent">Sobre a obra</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{nft.description}</p>
          </div>
          <dl className="grid gap-2.5 text-xs">
            {[
              ['Token ID', `#${nft.tokenId}`],
              ['Coleção', nft.collection.name],
              ['Criador', nft.creator],
              ['Padrão', 'ERC-721'],
              ['Rede', NETWORK_LABEL[nft.network]],
              ['Edição', `${nft.edition.number} de ${nft.edition.total}`],
              ['Cunhado em', new Date(nft.createdAt).toLocaleDateString('pt-BR')],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 border-b border-border pb-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </TabsContent>
      <TabsContent value="avaliacoes">
        <div className="grid gap-4 rounded-lg border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Rating value={ratingOf(nft)} />
            <span className="text-sm font-bold tabular-nums">{ratingOf(nft).toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">· {nft.likes} colecionadores curtiram</span>
          </div>
          <EmptyState
            title="Ainda sem avaliações escritas"
            description="As avaliações de compradores aparecerão aqui assim que o recurso for liberado."
            className="border-0 py-8"
          />
        </div>
      </TabsContent>
    </Tabs>
  )
}

function RelatedCarousel({ nft }: { nft: Nft }) {
  const { data, isPending, isError } = useNfts({ collection: nft.collection.id, pageSize: 12, sort: 'recent' }, { keepPrevious: false })
  const scroller = useRef<HTMLDivElement>(null)
  const items = data?.items.filter((i) => i.id !== nft.id) ?? []

  const scrollBy = (dir: 1 | -1) =>
    scroller.current?.scrollBy({ left: dir * (scroller.current.clientWidth * 0.8), behavior: 'smooth' })

  if (isError || (!isPending && items.length === 0)) return null

  return (
    <section aria-labelledby="relacionados" className="mt-16">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-accent">{nft.collection.name}</p>
          <h2 id="relacionados" className="text-xl font-extrabold uppercase tracking-tight">
            NFTs relacionados
          </h2>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" aria-label="Anterior" onClick={() => scrollBy(-1)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" aria-label="Próximo" onClick={() => scrollBy(1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div ref={scroller} className="hide-scrollbar -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
        {isPending
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="w-64 shrink-0">
                <NftCardSkeleton />
              </div>
            ))
          : items.map((item) => (
              <div key={item.id} className="w-64 shrink-0 snap-start">
                <NftCard nft={item} />
              </div>
            ))}
      </div>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-2" aria-busy="true" aria-label="Carregando NFT">
      <div className="grid gap-3">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <div className="grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      </div>
      <div className="grid content-start gap-4">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  )
}

export function NftDetailPage({ nftId }: { nftId: string }) {
  const { data: nft, isPending, isError, error, refetch } = useNft(nftId)
  usePageTitle(nft?.name ?? 'NFT')

  const notFound = isError && isApiError(error) && error.status === 404

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {isPending ? (
        <DetailSkeleton />
      ) : notFound ? (
        <EmptyState
          title="NFT não encontrado"
          description="Este NFT não existe ou foi removido do catálogo."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/mercado">Voltar ao mercado</Link>
            </Button>
          }
        />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <Breadcrumbs nft={nft} />
          <div className="mt-6 grid gap-10 lg:grid-cols-2">
            <Gallery nft={nft} />

            <div className="grid content-start gap-6">
              <div className="grid gap-2">
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
                  {nft.collection.name} · #{nft.tokenId}
                </p>
                <h1 className="text-3xl font-extrabold uppercase leading-tight tracking-tight sm:text-4xl">{nft.name}</h1>
              </div>

              <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Preço atual</p>
                  <EthPrice value={nft.price} className="text-4xl font-extrabold text-accent" />
                </div>
                <div className="flex items-center gap-2 pb-1">
                  <Rating value={ratingOf(nft)} />
                  <span className="text-xs text-muted-foreground tabular-nums">({nft.likes})</span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">{nft.description}</p>

              <ul className="flex flex-wrap gap-2" aria-label="Edição e atributos">
                <li>
                  <Badge variant="solid">
                    Edição {nft.edition.number}/{nft.edition.total}
                  </Badge>
                </li>
                <li>
                  <RarityBadge rarity={nft.rarity} />
                </li>
                <li>
                  <Badge variant="outline">{NETWORK_LABEL[nft.network]}</Badge>
                </li>
                <li>
                  <Badge variant={nft.status === 'available' ? 'success' : nft.status === 'sold' ? 'destructive' : 'warning'}>
                    {nft.status === 'available' ? 'Disponível' : nft.status === 'sold' ? 'Vendido' : 'Reservado'}
                  </Badge>
                </li>
              </ul>

              <Purchase key={nft.id} nft={nft} />

              <Separator />

              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Meta label="Token ID" value={`#${nft.tokenId}`} />
                <Meta label="Rede" value={NETWORK_LABEL[nft.network]} />
                <Meta label="Moeda" value={nft.currency} />
                <Meta label="Criador" value={nft.creator} />
                <Meta label="Coleção" value={nft.collection.name} />
                <Meta label="Versão" value={`v${nft.version}`} />
              </dl>

              <ShareRow />
            </div>
          </div>

          <DetailTabs nft={nft} />
          <RelatedCarousel nft={nft} />
        </>
      )}
    </div>
  )
}
