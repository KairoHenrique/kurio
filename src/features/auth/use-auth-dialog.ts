import { useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'

export type AuthMode = 'login' | 'register'

// dialog open/close is just ?auth=login|register
export function useAuthDialog() {
  const navigate = useNavigate()

  const open = useCallback(
    (mode: AuthMode = 'login') => {
      void navigate({
        to: '.',
        search: ((prev: Record<string, unknown>) => ({ ...prev, auth: mode })) as never,
        resetScroll: false,
      })
    },
    [navigate],
  )

  const close = useCallback(() => {
    void navigate({
      to: '.',
      search: (({ auth: _auth, ...rest }: Record<string, unknown>) => rest) as never,
      resetScroll: false,
    })
  }, [navigate])

  return { open, close }
}
