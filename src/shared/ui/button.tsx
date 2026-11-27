import type { ComponentProps } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/cn'

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border text-xs font-semibold uppercase tracking-widest transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-accent bg-accent text-accent-foreground hover:bg-accent-strong hover:border-accent-strong',
        outline: 'border-accent/60 bg-transparent text-accent hover:bg-accent-soft',
        secondary: 'border-border bg-surface-2 text-foreground hover:bg-surface-3',
        ghost: 'border-transparent bg-transparent text-foreground hover:bg-surface-2',
        destructive: 'border-destructive bg-destructive text-white hover:opacity-90',
        link: 'border-transparent bg-transparent normal-case tracking-normal text-accent underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 px-3',
        default: 'h-10 px-5',
        lg: 'h-12 px-8 text-sm',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...(asChild ? {} : { type: type ?? 'button' })}
      {...props}
    />
  )
}
