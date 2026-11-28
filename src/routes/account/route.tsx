import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { Heart, User, Wallet } from 'lucide-react'
import { useSession } from '@/features/auth/api'
import { requireAuth } from '@/shared/lib/auth-guard'
import { Avatar } from '@/shared/ui/avatar'

export const Route = createFileRoute('/account')({
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient, location.href),
  component: AccountLayout,
})

const linkClass =
  'flex items-center gap-2 rounded-md border border-transparent px-3 py-2.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground'
const activeLink = 'border-accent/40 bg-accent-soft text-accent'

function AccountLayout() {
  const { data: session } = useSession()

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[240px_1fr]">
      <aside aria-label="Menu da conta" className="grid content-start gap-4">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-4">
          {session && <Avatar name={session.user.displayName} src={session.user.avatarUrl} className="size-11 text-sm" />}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{session?.user.displayName}</p>
            <p className="truncate text-[11px] text-muted-foreground">@{session?.user.handle}</p>
          </div>
        </div>
        <nav className="grid gap-1 md:grid-cols-1" aria-label="Conta">
          <Link to="/account/profile" className={linkClass} activeProps={{ className: activeLink }}>
            <User className="size-4" /> Perfil
          </Link>
          <Link to="/account/wallets" className={linkClass} activeProps={{ className: activeLink }}>
            <Wallet className="size-4" /> Carteiras
          </Link>
          <Link to="/favoritos" className={linkClass} activeProps={{ className: activeLink }}>
            <Heart className="size-4" /> Favoritos
          </Link>
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
