import Link from 'next/link'
import { cn } from '@/lib/utils'
import { BRAND } from '@/lib/brand'

export function Logo({
  onDark = false,
  className,
  href = '/',
}: {
  onDark?: boolean
  className?: string
  href?: string
}) {
  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-2.5 font-semibold', className)}
    >
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-subtle"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" strokeWidth={2.4} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 20 L12 4 L20 20" />
          <path d="M8 14 H16" />
        </svg>
      </span>
      <span className={cn('text-[15px] tracking-tight', onDark ? 'text-white' : 'text-ink-900')}>
        {BRAND.name}
      </span>
    </Link>
  )
}
