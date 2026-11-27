import { createFileRoute } from '@tanstack/react-router'
import { cartQueryOptions } from '@/features/cart/api'
import { CartPage } from '@/features/cart/CartPage'

export const Route = createFileRoute('/cart')({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(cartQueryOptions)
  },
  component: CartPage,
})
