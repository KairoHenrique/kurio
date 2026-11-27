import { cn } from '@/shared/lib/cn'

export function DemoWatermark({ className }: { className?: string }) {
  return (
    <div
      className={cn('pointer-events-none absolute inset-0 z-[1] overflow-hidden rounded-[inherit]', className)}
      aria-hidden="true"
    >
      <span
        className={cn(
          'absolute -right-14 top-7 w-[11.5rem] rotate-45',
          'bg-accent py-1.5 text-center text-[11px] font-black uppercase leading-none tracking-[0.2em]',
          'text-accent-foreground shadow-[0_2px_10px_rgba(0,0,0,0.55)]',
        )}
      >
        Preview
      </span>
    </div>
  )
}
