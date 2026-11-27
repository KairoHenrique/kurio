import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { API_PATHS } from '@/domain/api-paths'
import {
  SessionSchema,
  type LoginInput,
  type RegisterInput,
  type Session,
} from '@/domain/schemas'
import { http, isApiError } from '@/shared/api/http'
import { reconnectSocket } from '@/shared/api/socket'
import { cartIdStorage, tokenStorage } from '@/shared/api/storage'

export const authKeys = {
  session: ['session'] as const,
}

// drop these on login/logout so we never leak another account's cache
const USER_SCOPED_KEYS = [['favorites'], ['cart'], ['profile'], ['wallets'], ['order'], ['orders'], ['quote']] as const

export const sessionQueryOptions = queryOptions({
  queryKey: authKeys.session,
  queryFn: async (): Promise<Session | null> => {
    if (!tokenStorage.get()) return null
    try {
      const { data } = await http.get(API_PATHS.auth.session())
      return SessionSchema.parse(data)
    } catch (error) {
      if (isApiError(error) && error.status === 401) return null
      throw error
    }
  },
  staleTime: 5 * 60_000,
})

export function useSession() {
  return useQuery(sessionQueryOptions)
}

export function clearUserCaches(queryClient: QueryClient): void {
  for (const key of USER_SCOPED_KEYS) queryClient.removeQueries({ queryKey: key })
}

function startSession(queryClient: QueryClient, session: Session): void {
  tokenStorage.set(session.token)
  queryClient.setQueryData(authKeys.session, session)
  // guest cart was merged server-side; X-Cart-Id refreshed by the interceptor
  void queryClient.invalidateQueries({ queryKey: ['cart'] })
  void queryClient.invalidateQueries({ queryKey: ['favorites'] })
  void reconnectSocket()
}

export function useSignIn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: LoginInput): Promise<Session> => {
      const { data } = await http.post(API_PATHS.auth.login(), input)
      return SessionSchema.parse(data)
    },
    onSuccess: (session) => startSession(queryClient, session),
  })
}

export function useSignUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: RegisterInput): Promise<Session> => {
      const { data } = await http.post(API_PATHS.auth.register(), input)
      return SessionSchema.parse(data)
    },
    onSuccess: (session) => startSession(queryClient, session),
  })
}

export function endSession(queryClient: QueryClient): void {
  tokenStorage.clear()
  cartIdStorage.clear()
  queryClient.setQueryData(authKeys.session, null)
  clearUserCaches(queryClient)
  // reconnect as guest so the old token isn't reused
  void reconnectSocket()
}

export function useSignOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      try {
        await http.post(API_PATHS.auth.logout())
      } catch {
        /* the local session is dropped regardless */
      }
    },
    onSettled: () => endSession(queryClient),
  })
}
