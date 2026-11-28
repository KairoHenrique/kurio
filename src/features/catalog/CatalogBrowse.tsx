import { useMemo, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { NFT_SORTS, type NftSort } from '@/domain/schemas'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Pagination } from '@/shared/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { EmptyState, ErrorState } from '@/shared/ui/state'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { useNfts } from './api'
import { Filters } from './home/Filters'
import { NETWORK_LABEL, NftCard, NftCardSkeleton } from './NftCard'
import { PAGE_SIZE, hasActiveFilters, toListParams, type HomeSearch, type HomeTab } from './search'

const SORT_LABEL: Record<NftSort, string> = {
  recent: 'Listados recentemente',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
  name: 'Nome (A–Z)',
}

const TAB_LABEL: Record<HomeTab, string> = {
  todos: 'Todos os NFTs',
  novos: 'Novos lançamentos',
  'em-alta': 'Em alta',
}

function ceilingOf(price: string): number {
  return Math.max(1, Math.ceil(Number(price) * 2) / 2)
}

interface CatalogBrowseProps {
  search: HomeSearch
  onSearchChange: (patch: Partial<HomeSearch>, options?: { keepPage?: boolean }) => void
}

export function CatalogBrowse({ search, onSearchChange }: CatalogBrowseProps) {
  const tab: HomeTab = search.tab ?? 'todos'
  const page = search.page ?? 1
  const [filtersOpen, setFiltersOpen] = useState(false)

  const list = useNfts(toListParams(search), { keepPrevious: tab === 'todos' })
  const spotlight = useNfts({ sort: 'price_desc', pageSize: 12 }, { keepPrevious: false })
  const priceCeiling = useMemo(() => {
    const top = (spotlight.data?.items ?? []).find((n) => n.status === 'available')
    return top ? ceilingOf(top.price) : null
  }, [spotlight.data])

  const { items, totalPages, total } = useMemo(() => {
    const data = list.data
    if (!data) return { items: [], totalPages: 0, total: 0 }
    if (tab !== 'em-alta') return { items: data.items, totalPages: data.totalPages, total: data.total }
    const ranked = [...data.items].sort((a, b) => b.likes - a.likes || a.name.localeCompare(b.name))
    const pages = Math.max(1, Math.ceil(ranked.length / PAGE_SIZE))
    const safePage = Math.min(Math.max(page, 1), pages)
    const start = (safePage - 1) * PAGE_SIZE
    return { items: ranked.slice(start, start + PAGE_SIZE), totalPages: pages, total: ranked.length }
  }, [list.data, tab, page])

  const facets = list.data?.facets ?? spotlight.data?.facets
  const collectionName = facets?.collections.find((c) => c.id === search.collection)?.name
  const filtered = hasActiveFilters(search)

  const clearFilters = () =>
    onSearchChange({
      q: undefined,
      collection: undefined,
      network: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      availableOnly: undefined,
      favoritesOnly: undefined,
    })

  const scrollToCatalog = () =>
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <section id="catalogo" aria-labelledby="catalogo-titulo" className="scroll-mt-24">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-accent">Catálogo</p>
          <h1 id="catalogo-titulo" className="text-3xl font-extrabold uppercase tracking-tight">
            Mercado
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Filtre por coleção, rede e preço. Explore todos os NFTs disponíveis.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="lg:hidden"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          aria-controls="filtros"
        >
          <SlidersHorizontal /> Filtros
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside id="filtros" aria-label="Filtros" className={cn('lg:block', filtersOpen ? 'block' : 'hidden')}>
          <div className="lg:sticky lg:top-24">
            <Filters search={search} facets={facets} priceCeiling={priceCeiling} onChange={(patch) => onSearchChange(patch)} />
          </div>
        </aside>

        <div className="grid min-w-0 content-start gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={tab}
              onValueChange={(value) => {
                onSearchChange({ tab: value === 'todos' ? undefined : (value as HomeTab), sort: undefined })
                scrollToCatalog()
              }}
            >
              <TabsList aria-label="Seções do catálogo" className="max-w-full flex-wrap">
                {(Object.keys(TAB_LABEL) as HomeTab[]).map((key) => (
                  <TabsTrigger key={key} value={key} className="px-3 sm:px-4">
                    {TAB_LABEL[key]}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            {tab === 'todos' ? (
              <div className="flex items-center gap-2">
                <span id="sort-label" className="hidden text-[11px] uppercase tracking-widest text-muted-foreground sm:inline">
                  Ordenar por
                </span>
                <Select
                  value={search.sort ?? 'recent'}
                  onValueChange={(value) => onSearchChange({ sort: value === 'recent' ? undefined : (value as NftSort) })}
                >
                  <SelectTrigger aria-labelledby="sort-label" className="h-9 w-52 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NFT_SORTS.map((sort) => (
                      <SelectItem key={sort} value={sort}>
                        {SORT_LABEL[sort]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
                {tab === 'em-alta' ? 'Por popularidade' : 'Mais recentes'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
            <span>
              {list.isPending ? 'Carregando…' : `${total} ${total === 1 ? 'NFT encontrado' : 'NFTs encontrados'}`}
            </span>
            {search.q && <FilterChip label={`Busca: ${search.q}`} onRemove={() => onSearchChange({ q: undefined })} />}
            {collectionName && (
              <FilterChip label={collectionName} onRemove={() => onSearchChange({ collection: undefined })} />
            )}
            {search.network && (
              <FilterChip label={NETWORK_LABEL[search.network]} onRemove={() => onSearchChange({ network: undefined })} />
            )}
            {(search.minPrice || search.maxPrice) && (
              <FilterChip
                label={`${search.minPrice ?? '0'} – ${search.maxPrice ?? '∞'} ETH`}
                onRemove={() => onSearchChange({ minPrice: undefined, maxPrice: undefined })}
              />
            )}
            {search.availableOnly && (
              <FilterChip label="Só disponíveis" onRemove={() => onSearchChange({ availableOnly: undefined })} />
            )}
            {search.favoritesOnly && (
              <FilterChip label="Só favoritos" onRemove={() => onSearchChange({ favoritesOnly: undefined })} />
            )}
            {filtered && (
              <button type="button" onClick={clearFilters} className="text-accent underline-offset-4 hover:underline">
                Limpar filtros
              </button>
            )}
          </div>

          {list.isError ? (
            <ErrorState error={list.error} onRetry={() => void list.refetch()} />
          ) : list.isPending ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: PAGE_SIZE }, (_, i) => (
                <NftCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="Nenhum NFT encontrado"
              description={filtered ? 'Tente ajustar ou limpar os filtros.' : 'O catálogo está vazio no momento.'}
              action={
                filtered ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div
              className={cn(
                'grid gap-5 sm:grid-cols-2 xl:grid-cols-3 transition-opacity',
                list.isPlaceholderData && 'opacity-60',
              )}
              aria-busy={list.isFetching}
            >
              {items.map((nft) => (
                <NftCard key={nft.id} nft={nft} showLikes={tab === 'em-alta'} />
              ))}
            </div>
          )}

          <Pagination
            page={Math.min(page, Math.max(totalPages, 1))}
            totalPages={totalPages}
            onChange={(next) => {
              onSearchChange({ page: next > 1 ? next : undefined }, { keepPage: true })
              scrollToCatalog()
            }}
          />
        </div>
      </div>
    </section>
  )
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Badge variant="default" className="gap-1.5 normal-case tracking-normal">
      {label}
      <button type="button" onClick={onRemove} aria-label={`Remover filtro ${label}`} className="hover:text-foreground">
        <X className="size-3" />
      </button>
    </Badge>
  )
}
