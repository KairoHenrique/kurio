import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/cn'

export const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest shadow-sm',
  {
    variants: {
      variant: {
        default: 'border-accent/50 bg-accent-soft text-accent',
        solid: 'border-accent bg-accent text-accent-foreground',
        outline: 'border-border-strong text-muted-foreground',
        success: 'border-success/50 bg-success/15 text-success',
        warning: 'border-orange-500 bg-orange-500 text-white shadow-[0_0_12px_rgba(249,115,22,0.55)]',
        destructive: 'border-destructive bg-destructive text-white',
        common: 'border-zinc-400/60 bg-zinc-500/30 text-zinc-100',
        rare: 'border-sky-300 bg-sky-500 text-white shadow-[0_0_10px_rgba(14,165,233,0.45)]',
        epic: 'border-fuchsia-300 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-[0_0_12px_rgba(217,70,239,0.5)]',
        legendary:
          'border-amber-200 bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-[#1a1208] shadow-[0_0_14px_rgba(251,191,36,0.65)]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps extends ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
