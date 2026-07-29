import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CancelSubscription } from '@/components/billing/cancel-subscription'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { exportsUsedThisPeriod, getAccess } from '@/lib/entitlements'
import { formatMoney, planPrice } from '@/lib/money'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Billing' }

const STATUS_TONE = {
  ACTIVE: 'success',
  PENDING: 'warning',
  HALTED: 'danger',
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
  COMPLETED: 'neutral',
  PAUSED: 'warning',
  CREATED: 'neutral',
  AUTHENTICATED: 'warning',
} as const

export default async function BillingPage() {
  const user = await requireUser('/dashboard/billing')
  const access = await getAccess()

  const [orders, ledger, exportsUsed] = await Promise.all([
    db.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 12,
      include: { items: true },
    }),
    db.creditLedger.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    exportsUsedThisPeriod(user.id),
  ])

  const subscription = access.subscription
  const plan = access.plan

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Billing
        </h1>
        <p className="mt-1.5 text-ink-500">
          Your plan, invoices and credit history.
        </p>
      </div>

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        {plan && subscription ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-semibold text-ink-900">
                    {plan.name}
                  </h2>
                  <Badge variant={STATUS_TONE[subscription.status]}>
                    {subscription.status.toLowerCase()}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-ink-500">{plan.tagline}</p>
              </div>

              <div className="text-right">
                <p className="text-2xl font-semibold tracking-tight text-ink-900">
                  {formatMoney(
                    planPrice(
                      plan,
                      subscription.currency,
                      subscription.interval,
                    ),
                    subscription.currency,
                  )}
                </p>
                <p className="text-sm text-ink-500">
                  per {subscription.interval === 'MONTHLY' ? 'month' : 'year'}
                </p>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 border-t border-ink-100 pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-ink-500">
                  {subscription.cancelAtPeriodEnd ? 'Access until' : 'Renews on'}
                </dt>
                <dd className="mt-0.5 font-medium text-ink-900">
                  {formatDate(subscription.currentPeriodEnd)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-500">AI credits</dt>
                <dd className="mt-0.5 font-medium text-ink-900">
                  {user.aiCredits} left of {plan.aiCreditsMonthly}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-500">Exports this month</dt>
                <dd className="mt-0.5 font-medium text-ink-900">
                  {exportsUsed}
                  {plan.resumeExportsMonthly < 0
                    ? ' (unlimited)'
                    : ` of ${plan.resumeExportsMonthly}`}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-ink-100 pt-6">
              <Button asChild variant="secondary" size="sm">
                <Link href="/pricing">Change plan</Link>
              </Button>

              {subscription.cancelAtPeriodEnd ? (
                <p className="text-sm text-ink-500">
                  Set to end on {formatDate(subscription.currentPeriodEnd)}. You
                  can resubscribe at any time.
                </p>
              ) : (
                <CancelSubscription
                  periodEnd={
                    subscription.currentPeriodEnd
                      ? formatDate(subscription.currentPeriodEnd)
                      : null
                  }
                />
              )}
            </div>
          </>
        ) : (
          <div className="text-center">
            <h2 className="font-semibold text-ink-900">No active plan</h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-500">
              The builder, AI tools and portfolio publishing all unlock with any
              plan.
            </p>
            <Button asChild className="mt-5">
              <Link href="/pricing">See plans</Link>
            </Button>
          </div>
        )}
      </section>

      <section>
        <h2 className="font-semibold text-ink-900">Orders</h2>
        {orders.length === 0 ? (
          <p className="mt-3 rounded-card border border-ink-200 bg-white p-6 text-sm text-ink-500">
            No store orders yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-card border border-ink-200 bg-white shadow-subtle">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-ink-100 bg-ink-50">
                <tr>
                  <th className="px-5 py-3 font-medium text-ink-500">Order</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Items</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Total</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Status</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-3 font-mono text-xs text-ink-700">
                      {order.orderNumber}
                    </td>
                    <td className="max-w-56 truncate px-5 py-3 text-ink-700">
                      {order.items.map((i) => i.titleSnapshot).join(', ')}
                    </td>
                    <td className="px-5 py-3 text-ink-900">
                      {formatMoney(order.total, order.currency)}
                    </td>
                    <td className="px-5 py-3">
                      <Badge
                        variant={
                          order.status === 'PAID'
                            ? 'success'
                            : order.status === 'REFUNDED'
                              ? 'neutral'
                              : order.status === 'FAILED'
                                ? 'danger'
                                : 'warning'
                        }
                      >
                        {order.status.toLowerCase()}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-ink-500">
                      {formatDate(order.paidAt ?? order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {ledger.length > 0 && (
        <section>
          <h2 className="font-semibold text-ink-900">Recent credit activity</h2>
          <ul className="mt-4 divide-y divide-ink-100 rounded-card border border-ink-200 bg-white shadow-subtle">
            {ledger.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between px-5 py-3 text-sm"
              >
                <div>
                  <p className="text-ink-900">{entry.reason}</p>
                  <p className="text-xs text-ink-400">
                    {formatDate(entry.createdAt)}
                  </p>
                </div>
                <span
                  className={
                    entry.delta > 0
                      ? 'font-medium text-success-500'
                      : 'font-medium text-ink-700'
                  }
                >
                  {entry.delta > 0 ? '+' : ''}
                  {entry.delta}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
