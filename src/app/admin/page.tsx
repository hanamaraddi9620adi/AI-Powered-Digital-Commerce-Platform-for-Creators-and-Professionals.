import type { Metadata } from 'next'
import { AlertTriangle, IndianRupee, ShoppingCart, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { db } from '@/lib/db'
import { formatMoney } from '@/lib/money'
import { formatDate } from '@/lib/utils'
import { isRazorpayReady } from '@/lib/razorpay/client'
import { isAiReady } from '@/lib/ai/client'
import { features } from '@/lib/env'
import { storageMode } from '@/lib/storage'

export const metadata: Metadata = { title: 'Admin' }

export default async function AdminPage() {
  const [
    userCount,
    activeSubs,
    paidOrders,
    revenueInr,
    revenueUsd,
    recentOrders,
    failedWebhooks,
    topProducts,
  ] = await Promise.all([
    db.user.count(),
    db.subscription.count({ where: { status: { in: ['ACTIVE', 'PENDING'] } } }),
    db.order.count({ where: { status: 'PAID' } }),
    db.order.aggregate({
      where: { status: 'PAID', currency: 'INR' },
      _sum: { total: true },
    }),
    db.order.aggregate({
      where: { status: 'PAID', currency: 'USD' },
      _sum: { total: true },
    }),
    db.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { user: { select: { email: true } }, items: true },
    }),
    db.webhookEvent.count({ where: { status: 'FAILED' } }),
    db.product.findMany({
      where: { salesCount: { gt: 0 } },
      orderBy: { salesCount: 'desc' },
      take: 5,
      select: { id: true, title: true, salesCount: true },
    }),
  ])

  const health = [
    { label: 'Razorpay', ready: isRazorpayReady(), note: 'Payments' },
    { label: 'Webhook secret', ready: features.razorpayWebhook, note: 'Fulfilment' },
    { label: 'Anthropic', ready: isAiReady(), note: 'AI features' },
    {
      label: 'Object storage',
      ready: features.remoteStorage,
      note: storageMode() === 'local' ? 'Using local disk' : 'Cloudflare R2',
    },
  ]

  const stats = [
    { label: 'Users', value: String(userCount), icon: Users },
    { label: 'Active subscriptions', value: String(activeSubs), icon: Users },
    { label: 'Paid orders', value: String(paidOrders), icon: ShoppingCart },
    {
      label: 'Store revenue',
      value: `${formatMoney(revenueInr._sum.total ?? 0, 'INR')} · ${formatMoney(revenueUsd._sum.total ?? 0, 'USD')}`,
      icon: IndianRupee,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Admin console
        </h1>
        <p className="mt-1.5 text-ink-500">
          Platform health and revenue at a glance.
        </p>
      </div>

      {failedWebhooks > 0 && (
        <div className="flex gap-2.5 rounded-card bg-danger-50 p-4 text-sm text-danger-500 ring-1 ring-danger-500/20">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            {failedWebhooks} webhook event{failedWebhooks === 1 ? '' : 's'} failed
            to process. Payments may not have been fulfilled — check the
            WebhookEvent table.
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-card border border-ink-200 bg-white p-5 shadow-subtle"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-ink-500">{stat.label}</p>
              <stat.icon className="size-4 text-ink-400" />
            </div>
            <p className="mt-2 text-xl font-semibold tracking-tight text-ink-900">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <h2 className="font-semibold text-ink-900">Integration status</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {health.map((item) => (
            <li
              key={item.label}
              className="flex items-center justify-between rounded-lg border border-ink-100 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-ink-900">{item.label}</p>
                <p className="text-xs text-ink-400">{item.note}</p>
              </div>
              <Badge variant={item.ready ? 'success' : 'warning'}>
                {item.ready ? 'Connected' : 'Not configured'}
              </Badge>
            </li>
          ))}
        </ul>
      </section>

      {topProducts.length > 0 && (
        <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
          <h2 className="font-semibold text-ink-900">Best sellers</h2>
          <ul className="mt-4 space-y-2.5">
            {topProducts.map((product) => (
              <li
                key={product.id}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-ink-700">{product.title}</span>
                <span className="font-medium text-ink-900">
                  {product.salesCount} sold
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="font-semibold text-ink-900">Recent orders</h2>
        {recentOrders.length === 0 ? (
          <p className="mt-3 rounded-card border border-ink-200 bg-white p-6 text-sm text-ink-500">
            No orders yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-card border border-ink-200 bg-white shadow-subtle">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-ink-100 bg-ink-50">
                <tr>
                  <th className="px-5 py-3 font-medium text-ink-500">Order</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Customer</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Items</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Total</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Status</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-3 font-mono text-xs text-ink-700">
                      {order.orderNumber}
                    </td>
                    <td className="px-5 py-3 text-ink-700">{order.user.email}</td>
                    <td className="max-w-48 truncate px-5 py-3 text-ink-600">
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
                            : order.status === 'FAILED'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {order.status.toLowerCase()}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-ink-500">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
