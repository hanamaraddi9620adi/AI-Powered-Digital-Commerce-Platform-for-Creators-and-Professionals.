import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Check, FileDown, Infinity as InfinityIcon, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ProductPurchase } from '@/components/store/product-purchase'
import { db } from '@/lib/db'
import { getRequestCurrency } from '@/lib/currency'
import { getAccess, ownsProduct } from '@/lib/entitlements'
import {
  applyPercent,
  formatMoney,
  productCompareAt,
  productPrice,
} from '@/lib/money'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const product = await db.product.findUnique({
    where: { slug },
    select: { title: true, subtitle: true, description: true },
  })

  if (!product) return { title: 'Not found' }

  return {
    title: product.title,
    description: product.subtitle ?? product.description.slice(0, 155),
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params

  const product = await db.product.findFirst({
    where: { slug, isActive: true },
  })

  if (!product) notFound()

  const [currency, access] = await Promise.all([
    getRequestCurrency(),
    getAccess(),
  ])

  const owned = await ownsProduct(product.id, product.includedInTier)
  const includedByPlan =
    product.includedInTier !== null && access.tier >= product.includedInTier

  const listPrice = productPrice(product, currency)
  const compareAt = productCompareAt(product, currency)
  const discountPercent = access.plan?.storeDiscountPercent ?? 0
  const payable = listPrice - applyPercent(listPrice, discountPercent)

  const highlights = (product.highlights as string[]) ?? []

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <Link
        href="/store"
        className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition-colors hover:text-ink-900"
      >
        <ArrowLeft className="size-4" />
        Back to store
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_360px]">
        <div>
          <Badge variant="neutral" className="capitalize">
            {product.category.replace(/_/g, ' ').toLowerCase()}
          </Badge>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance text-ink-900 sm:text-4xl">
            {product.title}
          </h1>

          {product.subtitle && (
            <p className="mt-3 text-lg text-ink-600">{product.subtitle}</p>
          )}

          <div className="mt-8 leading-relaxed text-ink-700">
            {product.description}
          </div>

          {highlights.length > 0 && (
            <div className="mt-10">
              <h2 className="text-sm font-semibold tracking-wide text-ink-500 uppercase">
                What you get
              </h2>
              <ul className="mt-4 space-y-3">
                {highlights.map((item) => (
                  <li key={item} className="flex gap-3 text-ink-700">
                    <Check className="mt-0.5 size-4.5 shrink-0 text-brand-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { icon: FileDown, label: 'Instant download after payment' },
              { icon: InfinityIcon, label: 'Lifetime access and free updates' },
              { icon: ShieldCheck, label: 'Secure Razorpay checkout' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-ink-200 bg-white p-4"
              >
                <item.icon className="size-5 text-brand-600" />
                <p className="mt-2.5 text-sm leading-snug text-ink-600">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-ink-200 bg-white p-6 shadow-raised">
            <ProductPurchase
              slug={product.slug}
              title={product.title}
              priceLabel={formatMoney(payable, currency)}
              compareAtLabel={
                compareAt && compareAt > listPrice
                  ? formatMoney(compareAt, currency)
                  : discountPercent > 0
                    ? formatMoney(listPrice, currency)
                    : null
              }
              owned={owned && !includedByPlan}
              includedByPlan={includedByPlan}
              discountPercent={discountPercent}
            />

            {!access.isSubscriber && product.includedInTier !== null && (
              <p className="mt-5 border-t border-ink-100 pt-5 text-sm text-ink-500">
                Included free on{' '}
                <Link
                  href="/pricing"
                  className="font-medium text-brand-700 underline underline-offset-4"
                >
                  {product.includedInTier >= 3 ? 'Elite' : 'Pro'}
                </Link>
                , along with the resume builder and AI tools.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
