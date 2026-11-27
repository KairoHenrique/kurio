import { http, HttpResponse } from 'msw'
import { API_ROUTES } from '@/domain/api-paths'
import { AddFavoriteInputSchema, type Favorite, type FavoriteListResponse } from '@/domain/schemas'
import { findNft, getFavorites, newId, nowIso, persist, toFavorite } from '../store'
import { api, errorResponse, notFound, parseBody, route } from './utils'

export const favoriteHandlers = [
  http.get(
    api(API_ROUTES.favorites.list),
    route({ auth: 'required' }, ({ userId }) => {
      const items = getFavorites(userId!)
        .map(toFavorite)
        .filter((f): f is Favorite => f !== null)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      return HttpResponse.json<FavoriteListResponse>({ items })
    }),
  ),

  // 201 created, 404 unknown nft, 409 already favorited.
  http.post(
    api(API_ROUTES.favorites.list),
    route({ auth: 'required' }, async ({ request, userId }) => {
      const parsed = await parseBody(request, AddFavoriteInputSchema)
      if ('response' in parsed) return parsed.response

      const nft = findNft(parsed.data.nftId)
      if (!nft) return notFound('NFT')

      const favorites = getFavorites(userId!)
      if (favorites.some((f) => f.nftId === nft.id)) {
        return errorResponse(409, 'ALREADY_FAVORITED', 'NFT is already in your favorites')
      }

      const record = { id: newId('fav'), nftId: nft.id, createdAt: nowIso() }
      favorites.push(record)
      persist()


      return HttpResponse.json(toFavorite(record), { status: 201 })
    }),
  ),

  // 204 removed, 404 not in favorites.
  http.delete(
    api(API_ROUTES.favorites.remove),
    route({ auth: 'required' }, ({ params, userId }) => {
      const favorites = getFavorites(userId!)
      const index = favorites.findIndex((f) => f.nftId === params.nftId)
      if (index === -1) return notFound('Favorite')

      favorites.splice(index, 1)
      persist()

      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
