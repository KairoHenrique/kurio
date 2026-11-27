import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { API_PATHS, HEADERS } from '@/domain/api-paths'
import { OrderSchema, QuoteSchema, type CreateOrderInput, type Order, type Quote } from '@/domain/schemas'
import { cartKeys } from '@/features/cart/api'
import { accountKeys } from '@/features/account/api'
import { catalogKeys } from '@/features/catalog/api'
import { http } from '@/shared/api/http'

export const orderKeys = {
  detail: (id: string) => ['order', id] as const,
}

export function useCreateQuote() {
  return useMutation({
    mutationFn: async (): Promise<Quote> => {
      const { data } = await http.post(API_PATHS.orders.quote())
      return QuoteSchema.parse(data)
    },
  })
}

export function newIdempotencyKey(): string {
  return globalThis.crypto?.randomUUID?.() ?? `idem_${Date.now()}_${Math.random().toString(36).slice(2)}`
}

interface CreateOrderVariables extends CreateOrderInput {
  // reuse on retry so we don't create the order twice
  idempotencyKey: string
}

export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ idempotencyKey, ...body }: CreateOrderVariables): Promise<Order> => {
      const { data } = await http.post(API_PATHS.orders.list(), body, {
        headers: { [HEADERS.idempotencyKey]: idempotencyKey },
      })
      return OrderSchema.parse(data)
    },
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order)
      void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      void queryClient.invalidateQueries({ queryKey: accountKeys.wallets })
      void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
    },
  })
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: async ({ signal }): Promise<Order> => {
      const { data } = await http.get(API_PATHS.orders.detail(id), { signal })
      return OrderSchema.parse(data)
    },
    // poll while in flight — socket might have been missed
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'pending' || status === 'processing' ? 4_000 : false
    },
  })
}
