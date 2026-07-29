import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-600 text-white shadow-subtle hover:bg-brand-700 active:bg-brand-800',
        secondary:
          'bg-white text-ink-900 ring-1 ring-ink-200 shadow-subtle hover:bg-ink-50 hover:ring-ink-300',
        ghost: 'text-ink-700 hover:bg-ink-100 hover:text-ink-900',
        danger: 'bg-danger-500 text-white hover:brightness-95',
        onDark:
          'bg-white text-ink-950 hover:bg-ink-100 shadow-raised',
        outlineOnDark:
          'text-white ring-1 ring-white/25 hover:bg-white/10 hover:ring-white/40',
      },
      size: {
        sm: 'h-8 px-3 text-sm [&_svg]:size-4',
        md: 'h-10 px-4 text-sm [&_svg]:size-4',
        lg: 'h-12 px-6 text-base [&_svg]:size-5',
        icon: 'size-9 [&_svg]:size-4',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Render as the child element — for wrapping a Link without nesting buttons. */
    asChild?: boolean
  }

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { buttonVariants }
