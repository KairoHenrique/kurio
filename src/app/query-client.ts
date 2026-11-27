import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/http'

// don't retry 4xx — they won't change
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false
  if (isApiError(error)) return error.status === 0 || error.status >= 500
  return false
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: shouldRetry,
      retryDelay: (attempt) => Math.min(500 * 2 ** attempt, 4_000),
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})
