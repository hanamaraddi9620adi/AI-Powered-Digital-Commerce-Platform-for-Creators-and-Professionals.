import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'bg-ink-100 text-ink-700',
        brand: 'bg-brand-50 text-brand-700 ring-1 ring-brand-100',
        success: 'bg-success-50 text-success-500 ring-1 ring-success-500/20',
        warning: 'bg-warning-50 text-warning-500 ring-1 ring-warning-500/20',
        danger: 'bg-danger-50 text-danger-500 ring-1 ring-danger-500/20',
        onDark: 'bg-white/10 text-white ring-1 ring-white/15 backdrop-blur',
      },
      size: {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-xs',
      },
    },
    defaultVariants: { variant: 'neutral', size: 'sm' },
  },
)

export function Badge({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...props} />
  )
}
