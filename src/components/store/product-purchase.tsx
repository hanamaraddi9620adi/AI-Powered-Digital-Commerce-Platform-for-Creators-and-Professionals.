'use client'

import Link from 'next/link'
import { useState } from 'react'
import { AlertCircle, Check, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BuyButton } from '@/components/store/buy-button'

/**
 * Purchase area for a product page.
 *
 * Ownership is decided on the server and passed in — this component only picks
 * which control to show. It never grants access on its own.
 */
export function ProductPurchase({
  slug,
  title,
  priceLabel,
  compareAtLabel,
  owned,
  includedByPlan,
  discountPercent,
}: {
  slug: string
  title: string
  priceLabel: string
  compareAtLabel?: string | null
  owned: boolean
  includedByPlan: boolean
  discountPercent: number
}) {
  const [error, setError] = useState<string | null>(null)

  if (owned || includedByPlan) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-lg bg-success-50 p-3 text-sm text-success-500 ring-1 ring-success-500/20">
          <Check className="size-4 shrink-0" />
          {includedByPlan
            ? 'Included with your plan'
            : 'You already own this'}
        </div>
        <Button asChild size="lg" className="w-full">
          <Link href="/dashboard/library">
            <Download />
            Go to your library
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-baseline gap-2.5">
        <span className="text-3xl font-semibold tracking-tight text-ink-900">
          {priceLabel}
        </span>
        {compareAtLabel && (
          <span className="text-ink-400 line-through">{compareAtLabel}</span>
        )}
      </div>

      {discountPercent > 0 && (
        <p className="text-sm text-success-500">
          Your plan discount of {discountPercent}% is applied at checkout.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-lg bg-danger-50 p-3 text-sm text-danger-500 ring-1 ring-danger-500/20"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <BuyButton
        slug={slug}
        title={title}
        size="lg"
        className="w-full"
        onFailure={setError}
      >
        Buy now
      </BuyButton>

      <p className="text-center text-xs text-ink-400">
        One-time payment · Instant download · Yours permanently
      </p>
    </div>
  )
}
