import type { Metadata } from 'next'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { db } from '@/lib/db'
import { getRequestCurrency } from '@/lib/currency'
import { getAccess, ownedProductIds } from '@/lib/entitlements'
import { formatMoney, productCompareAt, productPrice } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { ProductCategory } from '@/generated/prisma/enums'

export const metadata: Metadata = {
  title: 'Digital store',
  description:
    'Interview vaults, DSA guides, Notion systems, spreadsheets and contract packs. Buy once, keep forever.',
}

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  EBOOK: 'Ebooks',
  RESUME_PACK: 'Resume packs',
  NOTION_TEMPLATE: 'Notion templates',
  INTERVIEW_KIT: 'Interview kits',
  SPREADSHEET: 'Spreadsheets',
  UI_KIT: 'UI kits',
  CONTRACT_PACK: 'Contract packs',
  BUNDLE: 'Bundles',
}

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { category } = await searchParams

  const activeCategory =
    category && category in CATEGORY_LABELS
      ? (category as ProductCategory)
      : null

  const [products, currency, access] = await Promise.all([
    db.product.findMany({
      where: {
        isActive: true,
        ...(activeCategory ? { category: activeCategory } : {}),
      },
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
    }),
    getRequestCurrency(),
    getAccess(),
  ])

  const owned = access.user
    ? await ownedProductIds(access.user.id)
    : new Set<string>()

  const categories = Object.keys(CATEGORY_LABELS) as ProductCategory[]

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-8">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-balance text-ink-900 sm:text-5xl">
            The career library
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-600">
            Material worth paying for, not another list of free links. Buy what
            you need outright — or get the whole library included with Elite.
          </p>
        </div>

        <nav className="mt-8 flex flex-wrap gap-2">
          <Link
            href="/store"
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
              !activeCategory
                ? 'bg-ink-900 text-white'
                : 'bg-ink-100 text-ink-600 hover:bg-ink-200',
            )}
          >
            All
          </Link>
          {categories.map((key) => (
            <Link
              key={key}
              href={`/store?category=${key}`}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                activeCategory === key
                  ? 'bg-ink-900 text-white'
                  : 'bg-ink-100 text-ink-600 hover:bg-ink-200',
              )}
            >
              {CATEGORY_LABELS[key]}
            </Link>
          ))}
        </nav>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24">
        {products.length === 0 ? (
          <p className="rounded-card border border-ink-200 bg-white p-10 text-center text-ink-500">
            Nothing in this category yet. Check back soon.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const price = productPrice(product, currency)
              const compareAt = productCompareAt(product, currency)
              const isOwned = owned.has(product.id)
              const includedByPlan =
                product.includedInTier !== null &&
                access.tier >= product.includedInTier

              return (
                <Link
                  key={product.id}
                  href={`/store/${product.slug}`}
                  className="group flex flex-col rounded-card border border-ink-200 bg-white p-6 shadow-subtle transition-all hover:-translate-y-0.5 hover:shadow-raised"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Badge variant="neutral">
                      {CATEGORY_LABELS[product.category]}
                    </Badge>
                    {(isOwned || includedByPlan) && (
                      <Badge variant="success">
                        <Check className="size-3" />
                        {isOwned ? 'Owned' : 'Included'}
                      </Badge>
                    )}
                  </div>

                  <h2 className="mt-4 font-semibold text-ink-900 group-hover:text-brand-700">
                    {product.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-600">
                    {product.subtitle}
                  </p>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-xl font-semibold text-ink-900">
                      {formatMoney(price, currency)}
                    </span>
                    {compareAt && compareAt > price && (
                      <span className="text-sm text-ink-400 line-through">
                        {formatMoney(compareAt, currency)}
                      </span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
