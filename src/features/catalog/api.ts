import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { API_PATHS } from '@/domain/api-paths'
import {
  NftListResponseSchema,
  NftSchema,
  type Nft,
  type NftListParams,
  type NftListResponse,
} from '@/domain/schemas'
import { http } from '@/shared/api/http'

// strip empties so cache keys stay stable
function cleanParams(params: NftListParams): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    out[key] = value as string | number | boolean
  }
  return out
}

export const catalogKeys = {
  all: ['nfts'] as const,
  list: (params: NftListParams) => ['nfts', 'list', cleanParams(params)] as const,
  detail: (id: string) => ['nft', id] as const,
}

export function nftsQueryOptions(params: NftListParams) {
  return queryOptions({
    queryKey: catalogKeys.list(params),
    queryFn: async ({ signal }): Promise<NftListResponse> => {
      const { data } = await http.get(API_PATHS.nfts.list(), { params: cleanParams(params), signal })
      return NftListResponseSchema.parse(data)
    },
  })
}

export function useNfts(params: NftListParams, options: { keepPrevious?: boolean; enabled?: boolean } = {}) {
  return useQuery({
    ...nftsQueryOptions(params),
    placeholderData: options.keepPrevious === false ? undefined : keepPreviousData,
    enabled: options.enabled ?? true,
  })
}

export function nftQueryOptions(id: string) {
  return queryOptions({
    queryKey: catalogKeys.detail(id),
    queryFn: async ({ signal }): Promise<Nft> => {
      const { data } = await http.get(API_PATHS.nfts.detail(id), { signal })
      return NftSchema.parse(data)
    },
  })
}

export function useNft(id: string) {
  return useQuery(nftQueryOptions(id))
}
