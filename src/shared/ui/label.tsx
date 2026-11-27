import type { ComponentProps } from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cn } from '@/shared/lib/cn'

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'text-[11px] font-medium uppercase tracking-widest text-muted-foreground peer-disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
