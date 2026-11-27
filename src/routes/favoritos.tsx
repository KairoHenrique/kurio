import { createFileRoute } from '@tanstack/react-router'
import { FavoritesPage } from '@/features/favorites/FavoritesPage'
import { requireAuth } from '@/shared/lib/auth-guard'

export const Route = createFileRoute('/favoritos')({
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient, location.href),
  component: FavoritesPage,
})
