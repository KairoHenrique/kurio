import { cn } from '@/shared/lib/cn'

export function Avatar({
  name,
  src,
  className,
}: {
  name: string
  src?: string | null
  className?: string
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <span
      className={cn(
        'relative inline-grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface-2 text-lg font-bold text-accent',
        className,
      )}
      aria-hidden={!!src}
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials || '?'}
    </span>
  )
}
