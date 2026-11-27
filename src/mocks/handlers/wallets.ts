import { http, HttpResponse } from 'msw'
import { API_ROUTES } from '@/domain/api-paths'
import { CreateWalletInputSchema, type Wallet, type WalletListResponse } from '@/domain/schemas'
import { getWallets, newId, nowIso, persist } from '../store'
import { api, errorResponse, notFound, parseBody, route } from './utils'

const NEW_WALLET_BALANCE = '1'

export const walletHandlers = [
  http.get(
    api(API_ROUTES.wallets.list),
    route({ auth: 'required' }, ({ userId }) => HttpResponse.json<WalletListResponse>({ items: getWallets(userId!) })),
  ),

  // 201 connected, 409 duplicate address, 422 invalid address.
  http.post(
    api(API_ROUTES.wallets.list),
    route({ auth: 'required' }, async ({ request, userId }) => {
      const parsed = await parseBody(request, CreateWalletInputSchema)
      if ('response' in parsed) return parsed.response

      const wallets = getWallets(userId!)
      const address = parsed.data.address.toLowerCase()
      if (wallets.some((w) => w.address.toLowerCase() === address)) {
        return errorResponse(409, 'WALLET_DUPLICATE', 'This wallet is already connected', {
          fieldErrors: { address: ['Already connected'] },
        })
      }

      const wallet: Wallet = {
        id: newId('wallet'),
        label: parsed.data.label,
        address: parsed.data.address,
        network: parsed.data.network,
        balance: NEW_WALLET_BALANCE,
        isDefault: wallets.length === 0,
        createdAt: nowIso(),
      }
      wallets.push(wallet)
      persist()
      return HttpResponse.json(wallet, { status: 201 })
    }),
  ),

  // 200 wallet now default, 404 unknown wallet.
  http.put(
    api(API_ROUTES.wallets.default),
    route({ auth: 'required' }, ({ userId, params }) => {
      const wallets = getWallets(userId!)
      const target = wallets.find((w) => w.id === params.id)
      if (!target) return notFound('Wallet')

      for (const wallet of wallets) wallet.isDefault = wallet.id === target.id
      persist()
      return HttpResponse.json<WalletListResponse>({ items: wallets })
    }),
  ),

  // 204 disconnected, 404 unknown wallet.
  http.delete(
    api(API_ROUTES.wallets.detail),
    route({ auth: 'required' }, ({ userId, params }) => {
      const wallets = getWallets(userId!)
      const index = wallets.findIndex((w) => w.id === params.id)
      if (index === -1) return notFound('Wallet')

      const [removed] = wallets.splice(index, 1)
      if (removed?.isDefault && wallets[0]) wallets[0].isDefault = true
      persist()
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
