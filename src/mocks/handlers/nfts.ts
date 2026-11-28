import { http, HttpResponse } from 'msw'
import { API_ROUTES } from '@/domain/api-paths'
import { compareEth, gteEth, lteEth } from '@/domain/money'
import { NftListParamsSchema, type Collection, type Nft, type NftListResponse, type Network } from '@/domain/schemas'
import { findNft, getFavorites, store } from '../store'
import { api, notFound, route, validationError } from './utils'

function sortNfts(items: Nft[], sort: string): Nft[] {
  const sorted = [...items]
  switch (sort) {
    case 'price_asc':
      return sorted.sort((a, b) => compareEth(a.price, b.price))
    case 'price_desc':
      return sorted.sort((a, b) => compareEth(b.price, a.price))
    case 'name':
      return sorted.sort((a, b) => a.name.localeCompare(b.name))
    default:
      return sorted.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  }
}

function buildFacets(): NonNullable<NftListResponse['facets']> {
  const collections = new Map<string, Collection>()
  const networks = new Set<Network>()
  for (const nft of store.nfts) {
    collections.set(nft.collection.id, nft.collection)
    networks.add(nft.network)
  }
  return { collections: [...collections.values()], networks: [...networks] }
}

export const nftHandlers = [
  http.get(
    api(API_ROUTES.nfts.list),
    route({ auth: 'optional' }, ({ request, userId }) => {
      const url = new URL(request.url)
      const raw = Object.fromEntries(
        [...url.searchParams.entries()].filter(([, value]) => value !== ''),
      )
      const parsed = NftListParamsSchema.safeParse(raw)
      if (!parsed.success) {
        const fieldErrors: Record<string, string[]> = {}
        for (const issue of parsed.error.issues) {
          ;(fieldErrors[issue.path.join('.') || '_root'] ??= []).push(issue.message)
        }
        return validationError(fieldErrors, 'Invalid query parameters')
      }

      const params = parsed.data
      const { emptyCatalog } = store.conditions

      let items = emptyCatalog ? [] : store.nfts
      if (params.favoritesOnly) {
        if (!userId) items = []
        else {
          const ids = new Set(getFavorites(userId).map((f) => f.nftId))
          items = items.filter((n) => ids.has(n.id))
        }
      }
      if (params.q) {
        const needle = params.q.toLowerCase()
        items = items.filter(
          (n) =>
            n.name.toLowerCase().includes(needle) ||
            n.collection.name.toLowerCase().includes(needle) ||
            n.creator.toLowerCase().includes(needle) ||
            n.tokenId === needle.replace('#', ''),
        )
      }
      if (params.collection) items = items.filter((n) => n.collection.id === params.collection)
      if (params.network) items = items.filter((n) => n.network === params.network)
      if (params.status) items = items.filter((n) => n.status === params.status)
      if (params.minPrice) items = items.filter((n) => gteEth(n.price, params.minPrice!))
      if (params.maxPrice) items = items.filter((n) => lteEth(n.price, params.maxPrice!))

      const sorted = sortNfts(items, params.sort)
      const total = sorted.length
      const totalPages = Math.ceil(total / params.pageSize)
      const start = (params.page - 1) * params.pageSize

      const body: NftListResponse = {
        items: sorted.slice(start, start + params.pageSize),
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages,
        facets: buildFacets(),
      }
      return HttpResponse.json(body)
    }),
  ),

  http.get(
    api(API_ROUTES.nfts.detail),
    route({ auth: 'none' }, ({ params }) => {
      const nft = findNft(params.id!)
      return nft ? HttpResponse.json(nft) : notFound('NFT')
    }),
  ),
]
