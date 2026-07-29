import Link from 'next/link'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * Shown in place of a gated tool.
 *
 * This renders *instead of* the feature, not on top of it — the server never
 * sends the gated interface to the browser, so there is nothing to reveal by
 * deleting an element.
 */
export function Paywall({
  title,
  description,
  requiredPlan,
}: {
  title: string
  description: string
  requiredPlan?: string
}) {
  return (
    <div className="rounded-card border border-ink-200 bg-white p-10 text-center shadow-subtle">
      <span className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
        <Lock className="size-5" />
      </span>

      <h2 className="mt-5 text-lg font-semibold text-ink-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-md leading-relaxed text-ink-600">
        {description}
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/pricing">
            {requiredPlan ? `Upgrade to ${requiredPlan}` : 'See plans'}
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/templates">Browse templates</Link>
        </Button>
      </div>
    </div>
  )
}
