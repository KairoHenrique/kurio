import type { ReactNode } from 'react'
import { useRouterState } from '@tanstack/react-router'

// key={pathname} remounts so the enter animation always runs
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <div key={pathname} className="page-shell">
      {children}
    </div>
  )
}
