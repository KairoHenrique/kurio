import { Link } from '@tanstack/react-router'
import { Button } from '@/shared/ui/button'

export function NotFoundPage() {
  return (
    <div className="hero-glow mx-auto grid max-w-3xl place-items-center gap-5 px-4 py-24 text-center">
      <p className="text-7xl font-extrabold tracking-tighter text-accent sm:text-8xl">404</p>
      <h1 className="text-2xl font-extrabold uppercase tracking-tight">Página não encontrada</h1>
      <p className="max-w-md text-xs text-muted-foreground">
        O endereço que você tentou abrir não existe ou foi movido. Volte ao início e continue explorando.
      </p>
      <Button asChild size="lg">
        <Link to="/">Voltar ao início</Link>
      </Button>
    </div>
  )
}
