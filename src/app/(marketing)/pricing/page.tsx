import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, Minus } from 'lucide-react'
import { PricingTable, type PricingPlan } from '@/components/billing/pricing-table'
import { CurrencySwitcher } from '@/components/site/currency-switcher'
import { db } from '@/lib/db'
import { getRequestCurrency } from '@/lib/currency'
import { getAccess } from '@/lib/entitlements'
import { isRazorpayReady } from '@/lib/razorpay/client'

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Plans priced separately for India and the rest of the world. Monthly or yearly, cancel anytime.',
}

const FAQS = [
  {
    q: 'Which payment methods work?',
    a: 'Everything Razorpay supports: UPI, net banking, debit and credit cards, wallets, and international cards for USD customers.',
  },
  {
    q: 'Can I change plans later?',
    a: 'Yes. Upgrades take effect immediately. Downgrades apply from your next billing date so you keep what you already paid for.',
  },
  {
    q: 'Do I keep store purchases if I cancel?',
    a: 'Always. Anything bought outright is a permanent licence tied to your account. Only subscription features pause.',
  },
  {
    q: 'Is there a refund policy?',
    a: 'Subscriptions can be cancelled anytime and stop at the end of the paid period. Digital product purchases are covered by our refund policy for faulty or misdescribed files.',
  },
]

function tick(value: boolean | string) {
  if (value === true)
    return <Check className="mx-auto size-4 text-brand-600" aria-label="Included" />
  if (value === false)
    return <Minus className="mx-auto size-4 text-ink-300" aria-label="Not included" />
  return <span className="text-sm text-ink-700">{value}</span>
}

export default async function PricingPage() {
  const [plans, currency, access] = await Promise.all([
    db.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    getRequestCurrency(),
    getAccess(),
  ])

  const pricingPlans: PricingPlan[] = plans.map((plan) => ({
    id: plan.id,
    slug: plan.slug,
    name: plan.name,
    tagline: plan.tagline,
    tier: plan.tier,
    isFeatured: plan.isFeatured,
    highlights: (plan.highlights as string[]) ?? [],
    priceInrMonthly: plan.priceInrMonthly,
    priceInrYearly: plan.priceInrYearly,
    priceUsdMonthly: plan.priceUsdMonthly,
    priceUsdYearly: plan.priceUsdYearly,
  }))

  const rows: { label: string; values: (boolean | string)[] }[] = [
    {
      label: 'Resumes',
      values: plans.map((p) => (p.maxResumes < 0 ? 'Unlimited' : String(p.maxResumes))),
    },
    {
      label: 'PDF exports each month',
      values: plans.map((p) =>
        p.resumeExportsMonthly < 0 ? 'Unlimited' : String(p.resumeExportsMonthly),
      ),
    },
    {
      label: 'AI credits each month',
      values: plans.map((p) => String(p.aiCreditsMonthly)),
    },
    {
      label: 'Premium templates',
      values: plans.map((p) => p.allowsPremiumTemplates),
    },
    {
      label: 'Watermark-free exports',
      values: plans.map((p) => p.removesWatermark),
    },
    {
      label: 'Portfolio sites',
      values: plans.map((p) =>
        p.maxPortfolios < 0 ? 'Unlimited' : String(p.maxPortfolios),
      ),
    },
    {
      label: 'Custom domain',
      values: plans.map((p) => p.allowsCustomDomain),
    },
    {
      label: 'Store discount',
      values: plans.map((p) =>
        p.storeDiscountPercent > 0 ? `${p.storeDiscountPercent}% off` : false,
      ),
    },
  ]

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-10 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-balance text-ink-900 sm:text-5xl">
          Pick the plan that matches your search
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-ink-600">
          Priced independently for India and internationally — not a currency
          conversion. Cancel whenever you like.
        </p>

        <div className="mt-7 flex justify-center">
          <CurrencySwitcher current={currency} />
        </div>

        {!isRazorpayReady() && (
          <p className="mx-auto mt-6 max-w-xl rounded-lg bg-warning-50 p-3 text-sm text-warning-500 ring-1 ring-warning-500/20">
            Checkout is not live yet — Razorpay keys have not been added to this
            deployment.
          </p>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <PricingTable
          plans={pricingPlans}
          currency={currency}
          isSignedIn={access.isSignedIn}
          currentTier={access.tier}
        />
      </section>

      <section className="border-t border-ink-200 bg-white py-20">
        <div className="mx-auto max-w-5xl px-5">
          <h2 className="text-2xl font-semibold tracking-tight text-ink-900">
            Compare in detail
          </h2>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-ink-200">
                  <th className="py-3 pr-4 text-sm font-medium text-ink-500">
                    Feature
                  </th>
                  {plans.map((plan) => (
                    <th
                      key={plan.id}
                      className="px-4 py-3 text-center text-sm font-semibold text-ink-900"
                    >
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-b border-ink-100">
                    <th
                      scope="row"
                      className="py-3.5 pr-4 text-sm font-normal text-ink-700"
                    >
                      {row.label}
                    </th>
                    {row.values.map((value, index) => (
                      <td key={index} className="px-4 py-3.5 text-center">
                        {tick(value)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-20">
        <h2 className="text-2xl font-semibold tracking-tight text-ink-900">
          Billing questions
        </h2>
        <dl className="mt-8 divide-y divide-ink-200">
          {FAQS.map((faq) => (
            <div key={faq.q} className="py-5">
              <dt className="font-medium text-ink-900">{faq.q}</dt>
              <dd className="mt-2 leading-relaxed text-ink-600">{faq.a}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-8 text-sm text-ink-500">
          Still unsure?{' '}
          <Link
            href="/contact"
            className="font-medium text-brand-700 underline underline-offset-4"
          >
            Ask us
          </Link>{' '}
          before you buy.
        </p>
      </section>
    </>
  )
}
