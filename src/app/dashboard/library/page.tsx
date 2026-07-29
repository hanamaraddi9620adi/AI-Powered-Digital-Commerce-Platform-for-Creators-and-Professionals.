import type { Metadata } from 'next'
import Link from 'next/link'
import { Library, ShoppingBag } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DownloadButton } from '@/components/store/download-button'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { getAccess } from '@/lib/entitlements'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'My library' }

export default async function LibraryPage() {
  const user = await requireUser('/dashboard/library')
  const access = await getAccess()

  const [entitlements, includedProducts, orders] = await Promise.all([
    db.entitlement.findMany({
      where: { userId: user.id, revokedAt: null },
      include: { product: true },
      orderBy: { grantedAt: 'desc' },
    }),
    // Products the current plan grants without a purchase.
    access.tier > 0
      ? db.product.findMany({
          where: {
            isActive: true,
            includedInTier: { not: null, lte: access.tier },
          },
          orderBy: { sortOrder: 'asc' },
        })
      : Promise.resolve([]),
    db.order.findMany({
      where: { userId: user.id, status: 'PAID' },
      orderBy: { paidAt: 'desc' },
      take: 10,
      include: { items: true },
    }),
  ])

  const purchasedIds = new Set(entitlements.map((e) => e.productId))
  const planOnly = includedProducts.filter((p) => !purchasedIds.has(p.id))

  const everything = [
    ...entitlements.map((e) => ({
      product: e.product,
      source: 'Purchased' as const,
      date: e.grantedAt,
    })),
    ...planOnly.map((product) => ({
      product,
      source: 'Plan' as const,
      date: null,
    })),
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          My library
        </h1>
        <p className="mt-1.5 text-ink-500">
          Everything you own, plus anything your plan includes.
        </p>
      </div>

      {everything.length === 0 ? (
        <div className="rounded-card border border-dashed border-ink-300 bg-white p-12 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-ink-100 text-ink-400">
            <Library className="size-5" />
          </span>
          <h2 className="mt-4 font-semibold text-ink-900">
            Nothing here yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-500">
            Products you buy appear here permanently, and an Elite plan includes
            the entire library.
          </p>
          <Button asChild className="mt-6">
            <Link href="/store">
              <ShoppingBag />
              Browse the store
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {everything.map(({ product, source, date }) => (
            <div
              key={product.id}
              className="flex flex-col rounded-card border border-ink-200 bg-white p-5 shadow-subtle"
            >
              <div className="flex items-start justify-between gap-3">
                <Badge variant="neutral" className="capitalize">
                  {product.category.replace(/_/g, ' ').toLowerCase()}
                </Badge>
                <Badge variant={source === 'Purchased' ? 'success' : 'brand'}>
                  {source === 'Purchased' ? 'Owned' : 'Included with plan'}
                </Badge>
              </div>

              <h2 className="mt-3 font-semibold text-ink-900">
                {product.title}
              </h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-600">
                {product.subtitle}
              </p>

              {date && (
                <p className="mt-3 text-xs text-ink-400">
                  Added {formatDate(date)}
                </p>
              )}

              <div className="mt-4">
                <DownloadButton
                  productId={product.id}
                  size="sm"
                  variant="secondary"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {orders.length > 0 && (
        <section>
          <h2 className="font-semibold text-ink-900">Purchase history</h2>
          <div className="mt-4 overflow-hidden rounded-card border border-ink-200 bg-white shadow-subtle">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-100 bg-ink-50">
                <tr>
                  <th className="px-5 py-3 font-medium text-ink-500">Order</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Items</th>
                  <th className="px-5 py-3 font-medium text-ink-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-3 font-mono text-xs text-ink-700">
                      {order.orderNumber}
                    </td>
                    <td className="px-5 py-3 text-ink-700">
                      {order.items.map((i) => i.titleSnapshot).join(', ')}
                    </td>
                    <td className="px-5 py-3 text-ink-500">
                      {formatDate(order.paidAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
