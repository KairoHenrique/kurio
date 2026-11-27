import { Suspense, lazy } from 'react'
import { Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import type { RouterContext } from '@/app/router'
import { NotFoundPage } from '@/shared/ui/layout/NotFoundPage'
import { AppShell } from '@/shared/ui/layout/AppShell'

export interface RootSearch {
  auth?: 'login' | 'register'
}

// opt-in: VITE_ROUTER_DEVTOOLS=true (dev only)
const RouterDevtools = import.meta.env.DEV && import.meta.env.VITE_ROUTER_DEVTOOLS === 'true'
  ? lazy(() => import('@tanstack/router-devtools').then((m) => ({ default: m.TanStackRouterDevtools })))
  : () => null

export const Route = createRootRouteWithContext<RouterContext>()({
  validateSearch: (search: Record<string, unknown>): RootSearch => ({
    auth: search.auth === 'login' || search.auth === 'register' ? search.auth : undefined,
  }),
  component: RootComponent,
  notFoundComponent: NotFoundPage,
})

function RootComponent() {
  return (
    <AppShell>
      <Outlet />
      <Suspense fallback={null}>
        <RouterDevtools position="bottom-left" />
      </Suspense>
    </AppShell>
  )
}
