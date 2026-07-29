'use client'

import Link from 'next/link'
import { useState } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SubscribeButton } from '@/components/billing/subscribe-button'
import {
  formatMoney,
  monthlyEquivalent,
  planPrice,
  yearlySavingPercent,
  type BillingInterval,
} from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Currency } from '@/generated/prisma/enums'

export type PricingPlan = {
  id: string
  slug: string
  name: string
  tagline: string
  tier: number
  isFeatured: boolean
  highlights: string[]
  priceInrMonthly: number
  priceInrYearly: number
  priceUsdMonthly: number
  priceUsdYearly: number
}

export function PricingTable({
  plans,
  currency,
  isSignedIn,
  currentTier,
}: {
  plans: PricingPlan[]
  currency: Currency
  isSignedIn: boolean
  currentTier: number
}) {
  const [interval, setInterval] = useState<BillingInterval>('MONTHLY')
  const [error, setError] = useState<string | null>(null)

  const bestSaving = Math.max(
    0,
    ...plans.map((plan) => yearlySavingPercent(plan, currency)),
  )

  return (
    <div>
      <div className="flex flex-col items-center gap-4">
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex rounded-xl bg-ink-100 p-1"
        >
          {(['MONTHLY', 'YEARLY'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={interval === value}
              onClick={() => setInterval(value)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                interval === value
                  ? 'bg-white text-ink-900 shadow-subtle'
                  : 'text-ink-500 hover:text-ink-800',
              )}
            >
              {value === 'MONTHLY' ? 'Monthly' : 'Yearly'}
            </button>
          ))}
        </div>

        {bestSaving > 0 && (
          <p className="text-sm text-ink-500">
            Pay yearly and save up to{' '}
            <span className="font-medium text-success-500">{bestSaving}%</span>
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-auto mt-8 flex max-w-lg gap-2.5 rounded-lg bg-danger-50 p-3.5 text-sm text-danger-500 ring-1 ring-danger-500/20"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => {
          const price = planPrice(plan, currency, interval)
          const isCurrent = currentTier === plan.tier
          const isDowngrade = currentTier > plan.tier

          return (
            <div
              key={plan.id}
              className={cn(
                'relative flex flex-col rounded-card bg-white p-7',
                plan.isFeatured
                  ? 'border-2 border-brand-600 shadow-float'
                  : 'border border-ink-200 shadow-subtle',
              )}
            >
              {plan.isFeatured && (
                <span className="absolute -top-3 left-7 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-medium text-white">
                  Most popular
                </span>
              )}

              <h3 className="text-lg font-semibold text-ink-900">{plan.name}</h3>
              <p className="mt-1 text-sm text-ink-500">{plan.tagline}</p>

              <div className="mt-5">
                <span className="text-4xl font-semibold tracking-tight text-ink-900">
                  {formatMoney(price, currency)}
                </span>
                <span className="text-ink-500">
                  {interval === 'MONTHLY' ? ' /month' : ' /year'}
                </span>
                {interval === 'YEARLY' && (
                  <p className="mt-1.5 text-sm text-ink-500">
                    Works out to{' '}
                    {formatMoney(monthlyEquivalent(plan, currency), currency)} a
                    month
                  </p>
                )}
              </div>

              <div className="mt-6">
                {isCurrent ? (
                  <Button variant="secondary" className="w-full" disabled>
                    Your current plan
                  </Button>
                ) : !isSignedIn ? (
                  <Button
                    asChild
                    className="w-full"
                    variant={plan.isFeatured ? 'primary' : 'secondary'}
                  >
                    <Link href={`/signup?plan=${plan.slug}`}>
                      Get {plan.name}
                    </Link>
                  </Button>
                ) : (
                  <SubscribeButton
                    planSlug={plan.slug}
                    planName={plan.name}
                    interval={interval}
                    onFailure={setError}
                    className="w-full"
                    variant={plan.isFeatured ? 'primary' : 'secondary'}
                  >
                    {isDowngrade ? `Switch to ${plan.name}` : `Get ${plan.name}`}
                  </SubscribeButton>
                )}
              </div>

              <ul className="mt-7 space-y-3">
                {plan.highlights.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm text-ink-700">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}
