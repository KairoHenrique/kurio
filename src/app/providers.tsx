import { useEffect, type ReactNode } from 'react'
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { Toaster, toast } from 'sonner'
import { authKeys, clearUserCaches, sessionQueryOptions } from '@/features/auth/api'
import { reconnectSocket } from '@/shared/api/socket'
import { UNAUTHORIZED_EVENT, tokenStorage } from '@/shared/api/storage'
import { queryClient } from './query-client'

// warm session on boot; react to 401 / other-tab token changes
function SessionBootstrap() {
  const client = useQueryClient()

  useEffect(() => {
    void client.prefetchQuery(sessionQueryOptions)

    const onUnauthorized = () => {
      client.setQueryData(authKeys.session, null)
      clearUserCaches(client)
      void reconnectSocket()
      toast.error('Sua sessão expirou. Entre novamente.')
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== 'kurio_token') return
      if (!tokenStorage.get()) {
        client.setQueryData(authKeys.session, null)
        clearUserCaches(client)
      } else {
        void client.invalidateQueries({ queryKey: authKeys.session })
      }
    }

    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
      window.removeEventListener('storage', onStorage)
    }
  }, [client])

  return null
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionBootstrap />
      {children}
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: '!border !border-border-strong !bg-surface-2 !text-foreground !font-sans',
          },
        }}
      />
    </QueryClientProvider>
  )
}