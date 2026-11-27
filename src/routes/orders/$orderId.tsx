import { createFileRoute } from '@tanstack/react-router'
import { OrderPage } from '@/features/checkout/OrderPage'
import { requireAuth } from '@/shared/lib/auth-guard'

export const Route = createFileRoute('/orders/$orderId')({
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient, location.href),
  component: OrderRoute,
})

function OrderRoute() {
  const { orderId } = Route.useParams()
  return <OrderPage orderId={orderId} />
}
