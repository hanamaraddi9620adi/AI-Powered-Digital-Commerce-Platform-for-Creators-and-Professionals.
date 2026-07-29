'use client'

import { useTransition } from 'react'
import { setCurrency } from '@/app/actions/preferences'
import { cn } from '@/lib/utils'
import type { Currency } from '@/generated/prisma/enums'

const OPTIONS: { value: Currency; label: string }[] = [
  { value: 'INR', label: '₹ INR' },
  { value: 'USD', label: '$ USD' },
]

export function CurrencySwitcher({
  current,
  onDark = false,
  className,
}: {
  current: Currency
  onDark?: boolean
  className?: string
}) {
  const [pending, startTransition] = useTransition()

  return (
    <div
      role="group"
      aria-label="Display currency"
      className={cn(
        'inline-flex rounded-lg p-0.5',
        onDark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-ink-100',
        pending && 'opacity-60',
        className,
      )}
    >
      {OPTIONS.map((option) => {
        const active = option.value === current
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={pending}
            onClick={() => startTransition(() => setCurrency(option.value))}
            className={cn(
              'rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors',
              active
                ? onDark
                  ? 'bg-white text-ink-950'
                  : 'bg-white text-ink-900 shadow-subtle'
                : onDark
                  ? 'text-white/70 hover:text-white'
                  : 'text-ink-500 hover:text-ink-800',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
