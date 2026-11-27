import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/lib/cn'

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      aria-label="Kurio — início"
      className={cn(
        'inline-flex items-baseline text-[1.65rem] font-black uppercase leading-none tracking-[0.12em] transition-opacity hover:opacity-80',
        className,
      )}
    >
      <span className="text-accent">K</span>
      <span className="text-foreground">URIO</span>
    </Link>
  )
}
