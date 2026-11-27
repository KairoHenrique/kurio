import { Star } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

export function Rating({ value, max = 5, className }: { value: number; max?: number; className?: string }) {
  const rounded = Math.round(value * 2) / 2
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={`Nota ${value.toFixed(1)} de ${max}`}
    >
      {Array.from({ length: max }, (_, i) => {
        const filled = rounded >= i + 1
        const half = !filled && rounded >= i + 0.5
        return (
          <Star
            key={i}
            className={cn('size-4', filled ? 'fill-accent text-accent' : half ? 'fill-accent/50 text-accent' : 'text-border-strong')}
          />
        )
      })}
    </span>
  )
}
