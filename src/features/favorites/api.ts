import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { API_PATHS } from '@/domain/api-paths'
import {
  FavoriteListResponseSchema,
  type Favorite,
  type FavoriteListResponse,
  type Nft,
} from '@/domain/schemas'
import { useSession } from '@/features/auth/api'
import { http, isApiError } from '@/shared/api/http'

export const favoritesKeys = {
  all: ['favorites'] as const,
}

export function useFavorites() {
  const { data: session } = useSession()
  return useQuery({
    queryKey: favoritesKeys.all,
    enabled: !!session,
    queryFn: async ({ signal }): Promise<FavoriteListResponse> => {
      const { data } = await http.get(API_PATHS.favorites.list(), { signal })
      return FavoriteListResponseSchema.parse(data)
    },
  })
}

interface ToggleInput {
  nft: Nft
  favorite: boolean
}

export function useToggleFavorite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ nft, favorite }: ToggleInput) => {
      try {
        if (favorite) await http.post(API_PATHS.favorites.list(), { nftId: nft.id })
        else await http.delete(API_PATHS.favorites.remove(nft.id))
      } catch (error) {
        // already there / already gone — treat as success
        if (isApiError(error) && ((favorite && error.status === 409) || (!favorite && error.status === 404))) return
        throw error
      }
    },
    onMutate: async ({ nft, favorite }) => {
      await queryClient.cancelQueries({ queryKey: favoritesKeys.all })
      const previous = queryClient.getQueryData<FavoriteListResponse>(favoritesKeys.all)

      queryClient.setQueryData<FavoriteListResponse>(favoritesKeys.all, (old) => {
        const items = old?.items ?? []
        if (!favorite) return { items: items.filter((f) => f.nftId !== nft.id) }
        if (items.some((f) => f.nftId === nft.id)) return { items }
        const optimistic: Favorite = {
          id: `optimistic_${nft.id}`,
          nftId: nft.id,
          createdAt: new Date().toISOString(),
          nft,
        }
        return { items: [optimistic, ...items] }
      })
      return { previous }
    },
    onError: (_error, _input, context) => {
      // setQueryData(undefined) is a no-op — reset instead of leaving a stale optimistic row
      if (context?.previous) queryClient.setQueryData(favoritesKeys.all, context.previous)
      else void queryClient.resetQueries({ queryKey: favoritesKeys.all })
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: favoritesKeys.all })
      // keep Mercado "Só favoritos" in sync when hearts toggle
      void queryClient.invalidateQueries({ queryKey: ['nfts', 'list'] })
    },
  })
}
