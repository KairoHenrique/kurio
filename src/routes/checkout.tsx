import { createFileRoute } from '@tanstack/react-router'
import { CheckoutPage } from '@/features/checkout/CheckoutPage'
import { requireAuth } from '@/shared/lib/auth-guard'

export const Route = createFileRoute('/checkout')({
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient, location.href),
  component: CheckoutPage,
})
