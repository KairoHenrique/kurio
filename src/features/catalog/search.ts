import { z } from 'zod'
import { EthStringSchema, NetworkSchema, NftSortSchema, type NftListParams } from '@/domain/schemas'

export const HOME_TABS = ['todos', 'novos', 'em-alta'] as const
export type HomeTab = (typeof HOME_TABS)[number]

export const PAGE_SIZE = 9
// widest page the API allows — needed to rank "Em alta" client-side
const TRENDING_FETCH_SIZE = 48

// router JSON-parses numbers ("0.5" -> 0.5); coerce back to string
const text = z.preprocess(
  (v) => (v === undefined || v === null || v === '' ? undefined : String(v)),
  z.string().trim().min(1).optional(),
)

const eth = z.preprocess(
  (v) => (v === undefined || v === null || v === '' ? undefined : String(v)),
  EthStringSchema.optional(),
)

// .catch(undefined) so a bad URL never blows up the page
export const homeSearchSchema = z.object({
  q: text.catch(undefined),
  collection: text.catch(undefined),
  network: NetworkSchema.optional().catch(undefined),
  minPrice: eth.catch(undefined),
  maxPrice: eth.catch(undefined),
  sort: NftSortSchema.optional().catch(undefined),
  tab: z.enum(HOME_TABS).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  /** when true, hide reserved + sold — preprocess keeps the key optional for the router */
  availableOnly: z
    .preprocess((v) => {
      if (v === true || v === 'true' || v === '1') return true
      return undefined
    }, z.literal(true).optional())
    .catch(undefined),
  /** when true, only NFTs favorited by the signed-in user */
  favoritesOnly: z
    .preprocess((v) => {
      if (v === true || v === 'true' || v === '1') return true
      return undefined
    }, z.literal(true).optional())
    .catch(undefined),
})

export type HomeSearch = z.infer<typeof homeSearchSchema>

export function parseHomeSearch(search: Record<string, unknown>): HomeSearch {
  return homeSearchSchema.parse(search)
}

export function toListParams(search: HomeSearch): NftListParams {
  const tab: HomeTab = search.tab ?? 'todos'
  const filters = {
    q: search.q,
    collection: search.collection,
    network: search.network,
    minPrice: search.minPrice,
    maxPrice: search.maxPrice,
    status: search.availableOnly ? ('available' as const) : undefined,
    favoritesOnly: search.favoritesOnly,
  }

  if (tab === 'em-alta') {
    // no likes sort on the API — fetch wide page and rank client-side
    return { ...filters, sort: 'recent', page: 1, pageSize: TRENDING_FETCH_SIZE }
  }
  if (tab === 'novos') {
    // novos = recent available drops
    return { ...filters, sort: 'recent', status: 'available', page: search.page ?? 1, pageSize: PAGE_SIZE }
  }
  return { ...filters, sort: search.sort ?? 'recent', page: search.page ?? 1, pageSize: PAGE_SIZE }
}

export function hasActiveFilters(search: HomeSearch): boolean {
  return !!(
    search.q ||
    search.collection ||
    search.network ||
    search.minPrice ||
    search.maxPrice ||
    search.availableOnly ||
    search.favoritesOnly
  )
}
