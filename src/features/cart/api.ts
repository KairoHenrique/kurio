import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { API_PATHS } from '@/domain/api-paths'
import { CartSchema, type AddCartItemInput, type Cart } from '@/domain/schemas'
import { http } from '@/shared/api/http'

export const cartKeys = {
  all: ['cart'] as const,
}

export const cartQueryOptions = queryOptions({
  queryKey: cartKeys.all,
  queryFn: async ({ signal }): Promise<Cart> => {
    const { data } = await http.get(API_PATHS.cart.root(), { signal })
    return CartSchema.parse(data)
  },
  staleTime: 10_000,
})

export function useCart() {
  return useQuery(cartQueryOptions)
}

// mutations return the full cart — just put it in the cache
function useCartMutation<TInput>(fn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: TInput): Promise<Cart> => CartSchema.parse(await fn(input)),
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKeys.all, cart)
    },
  })
}

export function useAddToCart() {
  return useCartMutation<AddCartItemInput>(async (input) => (await http.post(API_PATHS.cart.items(), input)).data)
}

export function useRemoveCartItem() {
  return useCartMutation<string>(async (itemId) => (await http.delete(API_PATHS.cart.item(itemId))).data)
}

export function useUpdateCartItem() {
  return useCartMutation<{ itemId: string; nftId: string; quantity: number }>(
    async ({ itemId, quantity }) => (await http.patch(API_PATHS.cart.item(itemId), { quantity })).data,
  )
}

export function useApplyCoupon() {
  return useCartMutation<string>(async (code) => (await http.post(API_PATHS.cart.coupon(), { code })).data)
}

export function useRemoveCoupon() {
  return useCartMutation<void>(async () => (await http.delete(API_PATHS.cart.coupon())).data)
}
