import * as React from 'react'
import { cn } from '@/lib/utils'

const controlBase =
  'w-full rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-900 shadow-subtle transition-colors placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none disabled:bg-ink-50 disabled:text-ink-400 aria-[invalid=true]:border-danger-500'

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input className={cn(controlBase, 'h-10', className)} {...props} />
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<'textarea'>) {
  return (
    <textarea className={cn(controlBase, 'min-h-24 py-2 leading-relaxed', className)} {...props} />
  )
}

export function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return <select className={cn(controlBase, 'h-10 pr-8', className)} {...props} />
}

export function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return (
    <label
      className={cn('block text-sm font-medium text-ink-800', className)}
      {...props}
    />
  )
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="mt-1.5 text-sm text-danger-500">
      {children}
    </p>
  )
}

export function Hint({ children }: { children?: React.ReactNode }) {
  if (!children) return null
  return <p className="mt-1.5 text-sm text-ink-500">{children}</p>
}

/** Label + control + error, with the wiring between them handled once. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      <FieldError>{error}</FieldError>
      {!error && <Hint>{hint}</Hint>}
    </div>
  )
}
