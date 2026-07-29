import type { Metadata } from 'next'
import { PortfolioEditor } from '@/components/portfolio/portfolio-editor'
import { Paywall } from '@/components/dashboard/paywall'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { can, getAccess } from '@/lib/entitlements'
import { parsePortfolioData } from '@/lib/portfolio/schema'

export const metadata: Metadata = { title: 'Portfolio' }

export default async function PortfolioPage() {
  const user = await requireUser('/dashboard/portfolio')
  const access = await getAccess()

  if (!can(access, 'portfolio.create')) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Portfolio
        </h1>
        <Paywall
          title="Portfolio sites are on Pro and above"
          description="Fill in a form and get a personal site live on your own address — no hosting bill, no maintenance, no build step."
          requiredPlan="Pro"
        />
      </div>
    )
  }

  const site = await db.portfolioSite.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  })

  // Seed a sensible default address from the account so the field is rarely
  // empty on first visit.
  const suggested =
    site?.subdomain ??
    (user.name ?? user.email.split('@')[0] ?? 'me')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30)

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Portfolio
        </h1>
        <p className="mt-1.5 text-ink-500">
          A personal site you can send to anyone, live in a minute.
        </p>
      </div>

      <PortfolioEditor
        siteId={site?.id}
        initialSubdomain={suggested}
        initialTheme={site?.theme ?? 'minimal'}
        initialPublished={site?.isPublished ?? false}
        initialData={parsePortfolioData(site?.data)}
      />
    </div>
  )
}
