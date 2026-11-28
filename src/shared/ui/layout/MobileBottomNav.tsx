import { Link } from '@tanstack/react-router'
import { Heart, Home, ShoppingBag, ShoppingCart, User } from 'lucide-react'
import { useSession } from '@/features/auth/api'
import { useAuthDialog } from '@/features/auth/use-auth-dialog'
import { useCart } from '@/features/cart/api'
import { cn } from '@/shared/lib/cn'

const itemClass =
  'relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors'
const activeClass = 'text-accent'

export function MobileBottomNav() {
  const { data: session } = useSession()
  const { data: cart } = useCart()
  const { open } = useAuthDialog()
  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0

  return (
    <nav aria-label="Navegação móvel" className="fixed inset-x-0 bottom-0 z-40 md:hidden">
      <div className="relative mx-auto flex max-w-lg items-end border-t border-border bg-background/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        {session ? (
          <Link to="/favoritos" className={itemClass} activeProps={{ className: cn(itemClass, activeClass) }}>
            <Heart className="size-5" />
            Favoritos
          </Link>
        ) : (
          <button type="button" className={itemClass} onClick={() => open('login')}>
            <Heart className="size-5" />
            Favoritos
          </button>
        )}

        <Link
          to="/mercado"
          className={itemClass}
          activeProps={{ className: cn(itemClass, activeClass) }}
          activeOptions={{ exact: false, includeSearch: false }}
        >
          <ShoppingBag className="size-5" />
          Mercado
        </Link>

        <div className="relative flex w-16 shrink-0 justify-center">
          <Link
            to="/"
            aria-label="Início"
            className="-mt-5 grid size-14 place-items-center rounded-full border-4 border-background bg-accent text-accent-foreground shadow-lg shadow-accent/30"
          >
            <Home className="size-6" />
          </Link>
        </div>

        <Link to="/cart" className={itemClass} activeProps={{ className: cn(itemClass, activeClass) }}>
          <span className="relative">
            <ShoppingCart className="size-5" />
            {count > 0 && (
              <span className="absolute -right-2 -top-1.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[9px] font-bold leading-4 text-accent-foreground">
                {count}
              </span>
            )}
          </span>
          Carrinho
        </Link>

        {session ? (
          <Link to="/account/profile" className={itemClass} activeProps={{ className: cn(itemClass, activeClass) }}>
            <User className="size-5" />
            Conta
          </Link>
        ) : (
          <button type="button" className={itemClass} onClick={() => open('login')}>
            <User className="size-5" />
            Entrar
          </button>
        )}
      </div>
    </nav>
  )
}
