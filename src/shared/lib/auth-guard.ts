import { redirect } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { sessionQueryOptions } from '@/features/auth/api'
import { tokenStorage } from '@/shared/api/storage'

// protected routes: guests go to /login?redirect=...
export async function requireAuth(queryClient: QueryClient, href: string): Promise<void> {
  if (tokenStorage.get()) {
    const session = await queryClient.fetchQuery({ ...sessionQueryOptions, staleTime: 60_000 })
    if (session) return
  }
  throw redirect({ to: '/login', search: { redirect: href } })
}

// block open redirects — only in-app paths
export function safeRedirect(target: string | undefined, fallback = '/'): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) return fallback
  return target
}
