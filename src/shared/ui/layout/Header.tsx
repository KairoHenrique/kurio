import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { LogIn, LogOut, Menu, Search, ShoppingCart, User, X } from 'lucide-react'
import { toast } from 'sonner'
import { useSession, useSignOut } from '@/features/auth/api'
import { useAuthDialog } from '@/features/auth/use-auth-dialog'
import { useCart } from '@/features/cart/api'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Logo } from './Logo'

const NAV_LINKS = [
  { to: '/', label: 'Início', exact: true },
  { to: '/mercado', label: 'Mercado', exact: false },
  { to: '/criadores', label: 'Criadores', exact: false },
  { to: '/aprenda', label: 'Aprenda', exact: false },
] as const

const navLinkClass =
  'nav-link-grow relative inline-block text-[0.95rem] font-semibold uppercase tracking-[0.06em] text-foreground/90'

export function Header() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { data: session } = useSession()
  const { data: cart } = useCart()
  const signOut = useSignOut()
  const { open } = useAuthDialog()
  const [searching, setSearching] = useState(false)
  const [term, setTerm] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    const q = term.trim()
    void navigate({ to: '/mercado', search: q ? { q } : {} })
    setSearching(false)
    setMenuOpen(false)
  }

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 w-full transition-all duration-300',
          scrolled
            ? 'border-b border-white/10 bg-[rgba(13,10,8,0.92)] py-3 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-[16px]'
            : 'border-b border-transparent bg-transparent py-5',
        )}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
          <Logo />

          <nav aria-label="Principal" className="hidden flex-1 items-center justify-center gap-8 lg:flex">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={navLinkClass}
                activeProps={{ className: cn(navLinkClass, 'active text-accent') }}
                activeOptions={{ exact: item.exact, includeSearch: false }}
              >
                {item.label}
              </Link>
            ))}
            {session && (
              <Link
                to="/favoritos"
                className={navLinkClass}
                activeProps={{ className: cn(navLinkClass, 'active text-accent') }}
                activeOptions={{ exact: false, includeSearch: false }}
              >
                Favoritos
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            {searching ? (
              <form onSubmit={submitSearch} role="search" className="flex items-center gap-1">
                <Input
                  autoFocus
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Buscar…"
                  aria-label="Buscar"
                  className="h-9 w-36 sm:w-52"
                />
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Fechar busca" onClick={() => setSearching(false)}>
                  <X />
                </Button>
              </form>
            ) : (
              <button
                type="button"
                aria-label="Buscar"
                onClick={() => setSearching(true)}
                className="grid size-10 place-items-center rounded-full text-foreground/80 transition-colors hover:text-accent"
              >
                <Search className="size-5" />
              </button>
            )}

            <Link
              to="/cart"
              aria-label={`Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}`}
              className="relative grid size-10 place-items-center rounded-full text-foreground/80 transition-colors hover:text-accent"
            >
              <ShoppingCart className="size-5" />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-4 text-accent-foreground">
                  {count}
                </span>
              )}
            </Link>

            {session ? (
              <div className="hidden items-center gap-2 lg:flex">
                <Link
                  to="/account/profile"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  <User className="size-3.5" />
                  {session.user.displayName.split(' ')[0]}
                </Link>
                <button
                  type="button"
                  aria-label="Sair"
                  disabled={signOut.isPending}
                  className="grid size-10 place-items-center rounded-full text-foreground/70 transition-colors hover:text-accent disabled:opacity-50"
                  onClick={() =>
                    signOut.mutate(undefined, {
                      onSuccess: () => {
                        toast.success('Você saiu da sua conta.')
                        void navigate({ to: '/' })
                      },
                    })
                  }
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => open('login')}
                className="hidden items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-bold uppercase tracking-wider text-accent-foreground transition-opacity hover:opacity-90 lg:inline-flex"
              >
                Entrar
                <LogIn className="size-3.5" />
              </button>
            )}

            <button
              type="button"
              className="grid size-11 place-items-center rounded-[10px] border border-border bg-surface transition-transform active:scale-95 lg:hidden"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              aria-controls="nav-drawer"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      <div
        className={cn('fixed inset-0 z-50 lg:hidden', menuOpen ? 'pointer-events-auto' : 'pointer-events-none')}
        aria-hidden={!menuOpen}
      >
        <button
          type="button"
          className={cn('absolute inset-0 bg-black/65 transition-opacity duration-300', menuOpen ? 'opacity-100' : 'opacity-0')}
          aria-label="Fechar menu"
          onClick={() => setMenuOpen(false)}
        />
        <nav
          id="nav-drawer"
          aria-label="Menu móvel"
          className={cn(
            'absolute inset-y-0 right-0 flex w-[min(80vw,320px)] flex-col gap-2 border-l border-border bg-[#15100c] px-5 pb-8 pt-24 shadow-[-10px_0_40px_rgba(0,0,0,0.9)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            menuOpen ? 'translate-x-0' : 'translate-x-[105%]',
          )}
        >
          {NAV_LINKS.map((item) => {
            const active = item.exact
              ? pathname === item.to
              : pathname === item.to || pathname.startsWith(`${item.to}/`)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'nav-drawer-link rounded-[10px] border border-[#2e231a] bg-[#1d1610] px-4 py-3.5 text-lg font-black uppercase tracking-wider text-foreground',
                  active && 'is-active border-accent bg-[#261d15] text-accent',
                )}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            )
          })}
          {session && (
            <Link
              to="/favoritos"
              className={cn(
                'nav-drawer-link rounded-[10px] border border-[#2e231a] bg-[#1d1610] px-4 py-3.5 text-lg font-black uppercase tracking-wider text-foreground',
                pathname.startsWith('/favoritos') && 'is-active border-accent bg-[#261d15] text-accent',
              )}
              onClick={() => setMenuOpen(false)}
            >
              Favoritos
            </Link>
          )}
          <div className="mt-4 grid gap-2 border-t border-border pt-4">
            {session ? (
              <>
                <Link
                  to="/account/profile"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-border px-4 py-3 text-sm font-semibold uppercase tracking-wider"
                >
                  <User className="size-4" /> Conta
                </Link>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-[10px] px-4 py-3 text-left text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                  disabled={signOut.isPending}
                  onClick={() =>
                    signOut.mutate(undefined, {
                      onSuccess: () => {
                        toast.success('Você saiu da sua conta.')
                        setMenuOpen(false)
                        void navigate({ to: '/' })
                      },
                    })
                  }
                >
                  <LogOut className="size-4" /> Sair
                </button>
              </>
            ) : (
              <button
                type="button"
                className="rounded-[10px] bg-accent px-4 py-3 text-sm font-bold uppercase tracking-wider text-accent-foreground"
                onClick={() => {
                  setMenuOpen(false)
                  open('login')
                }}
              >
                Entrar
              </button>
            )}
          </div>
        </nav>
      </div>
    </>
  )
}
