import { useEffect, type ReactNode } from 'react'
import { useRouter } from '@tanstack/react-router'
import { RealtimeProvider } from '@/app/realtime'
import { AuthDialog } from '@/features/auth/AuthDialog'
import { UNAUTHORIZED_EVENT } from '@/shared/api/storage'
import { Footer } from './Footer'
import { Header } from './Header'
import { MobileBottomNav } from './MobileBottomNav'
import { PageTransition } from './PageTransition'

const PROTECTED_PREFIXES = ['/checkout', '/account', '/orders', '/favoritos']

// 401 on a protected page → send to login
function SessionGuard() {
  const router = useRouter()

  useEffect(() => {
    const onUnauthorized = () => {
      const path = router.state.location.pathname
      if (PROTECTED_PREFIXES.some((p) => path.startsWith(p))) {
        void router.navigate({ to: '/login', search: { redirect: router.state.location.href } })
      }
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [router])

  return null
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-foreground"
      >
        Pular para o conteúdo
      </a>
      <RealtimeProvider />
      <SessionGuard />
      <Header />
      <main id="conteudo" className="flex-1 pb-16 md:pb-0">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
      <MobileBottomNav />
      <AuthDialog />
    </div>
  )
}
