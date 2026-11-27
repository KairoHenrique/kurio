import { Link } from '@tanstack/react-router'
import { Logo } from './Logo'

const LINKS = [
  { label: 'Início', to: '/' as const },
  { label: 'Mercado', to: '/mercado' as const },
  { label: 'Criadores', to: '/criadores' as const },
  { label: 'Aprenda', to: '/aprenda' as const },
  { label: 'Favoritos', to: '/favoritos' as const },
  { label: 'Carrinho', to: '/cart' as const },
] as const

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-surface pb-20 md:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="grid gap-2">
          <Logo className="text-[1.35rem]" />
          <p className="text-xs text-muted-foreground">Marketplace de NFTs · colecione com confiança.</p>
        </div>

        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-xs text-muted-foreground transition-colors hover:text-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-4 text-center text-[11px] text-muted-foreground sm:px-6 md:text-left">
          © {new Date().getFullYear()} Kurio
        </p>
      </div>
    </footer>
  )
}
