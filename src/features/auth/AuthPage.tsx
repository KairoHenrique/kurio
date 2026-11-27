import { Link, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { safeRedirect } from '@/shared/lib/auth-guard'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { useSession } from './api'
import { LoginForm, RegisterForm } from './AuthForms'

interface AuthPageProps {
  mode: 'login' | 'register'
  redirect?: string
}

export function AuthPage({ mode, redirect }: AuthPageProps) {
  usePageTitle(mode === 'login' ? 'Entrar' : 'Criar conta')
  const router = useRouter()
  const { data: session } = useSession()
  const target = safeRedirect(redirect)

  const goNext = () => router.history.replace(target)

  useEffect(() => {
    if (session) router.history.replace(target)
  }, [session, router, target])

  return (
    <div className="hero-glow grid place-items-center px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-border-strong bg-surface p-8 shadow-2xl shadow-black/40">
        <p className="text-[10px] uppercase tracking-widest text-accent">Kurio</p>
        <h1 className="mb-1 text-2xl font-extrabold uppercase tracking-tight">
          {mode === 'login' ? 'Entrar' : 'Criar conta'}
        </h1>
        <p className="mb-6 text-xs text-muted-foreground">
          {mode === 'login'
            ? redirect
              ? 'Entre para continuar de onde você parou.'
              : 'Acesse sua conta Kurio.'
            : 'Crie sua conta para comprar e colecionar NFTs.'}
        </p>
        {mode === 'login' ? (
          <LoginForm
            onSuccess={goNext}
            onSwitch={() => void router.navigate({ to: '/register', search: redirect ? { redirect } : {} })}
          />
        ) : (
          <RegisterForm
            onSuccess={goNext}
            onSwitch={() => void router.navigate({ to: '/login', search: redirect ? { redirect } : {} })}
          />
        )}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            ← Voltar ao início
          </Link>
        </p>
      </div>
    </div>
  )
}
