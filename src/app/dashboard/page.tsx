import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  FileText,
  Globe,
  Library,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import {
  can,
  ensureMonthlyCredits,
  exportsUsedThisPeriod,
  getAccess,
} from '@/lib/entitlements'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const user = await requireUser('/dashboard')
  const access = await getAccess()

  // Safety net for the monthly allowance. The webhook grants credits on
  // `subscription.charged`; this covers the case where a delivery was missed.
  // It is guarded by a unique constraint, so repeat visits cannot farm credits.
  if (access.plan && access.plan.aiCreditsMonthly > 0) {
    await ensureMonthlyCredits(user.id, access.plan.aiCreditsMonthly)
  }

  const [resumeCount, letterCount, ownedCount, exportsUsed, recentResumes] =
    await Promise.all([
      db.resume.count({ where: { userId: user.id, isArchived: false } }),
      db.coverLetter.count({ where: { userId: user.id } }),
      db.entitlement.count({ where: { userId: user.id, revokedAt: null } }),
      exportsUsedThisPeriod(user.id),
      db.resume.findMany({
        where: { userId: user.id, isArchived: false },
        orderBy: { updatedAt: 'desc' },
        take: 3,
        select: { id: true, title: true, updatedAt: true, templateId: true },
      }),
    ])

  const exportLimit = access.plan?.resumeExportsMonthly ?? 0
  const firstName = user.name?.split(' ')[0] ?? 'there'

  const stats = [
    {
      label: 'Resumes',
      value: String(resumeCount),
      sub:
        access.plan && access.plan.maxResumes >= 0
          ? `of ${access.plan.maxResumes}`
          : access.plan
            ? 'unlimited'
            : 'plan required',
      icon: FileText,
    },
    {
      label: 'AI credits',
      value: String(user.aiCredits),
      sub: access.plan ? `${access.plan.aiCreditsMonthly}/month` : 'plan required',
      icon: Zap,
    },
    {
      label: 'Exports this month',
      value: String(exportsUsed),
      sub: exportLimit < 0 ? 'unlimited' : `of ${exportLimit}`,
      icon: ArrowRight,
    },
    {
      label: 'Owned products',
      value: String(ownedCount),
      sub: 'in your library',
      icon: Library,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1.5 text-ink-500">
          {access.plan
            ? `You are on ${access.plan.name}. Everything below is unlocked.`
            : 'Choose a plan to unlock the builder and AI tools.'}
        </p>
      </div>

      {!access.isSubscriber && (
        <div className="rounded-card border border-brand-200 bg-brand-50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-ink-900">
                Your tools are waiting
              </h2>
              <p className="mt-1 text-sm text-ink-600">
                The resume builder, AI cover letters and portfolio publishing all
                open with any plan.
              </p>
            </div>
            <Button asChild>
              <Link href="/pricing">
                See plans
                <ArrowRight />
              </Link>
            </Button>
          </div>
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
            <p className="mt-2 text-2xl font-semibold tracking-tight text-ink-900">
              {stat.value}
            </p>
            <p className="mt-0.5 text-xs text-ink-400">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {[
          {
            href: '/dashboard/resumes',
            icon: FileText,
            title: 'Build a resume',
            body: 'Pick a template, fill it in, export an ATS-ready PDF.',
            locked: !can(access, 'resume.builder'),
          },
          {
            href: '/dashboard/cover-letters',
            icon: Sparkles,
            title: 'Write a cover letter',
            body: 'Paste a job description and get a tailored draft plus a match score.',
            locked: !can(access, 'ai.coverLetter'),
          },
          {
            href: '/dashboard/portfolio',
            icon: Globe,
            title: 'Publish a portfolio',
            body: 'Get a personal site live on your own subdomain.',
            locked: !can(access, 'portfolio.create'),
          },
        ].map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="group rounded-card border border-ink-200 bg-white p-6 shadow-subtle transition-all hover:-translate-y-0.5 hover:shadow-raised"
          >
            <div className="flex items-start justify-between">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <action.icon className="size-5" />
              </span>
              {action.locked && <Badge variant="neutral">Locked</Badge>}
            </div>
            <h3 className="mt-4 font-semibold text-ink-900 group-hover:text-brand-700">
              {action.title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-600">
              {action.body}
            </p>
          </Link>
        ))}
      </div>

      {recentResumes.length > 0 && (
        <div className="rounded-card border border-ink-200 bg-white shadow-subtle">
          <div className="flex items-center justify-between border-b border-ink-100 p-5">
            <h2 className="font-semibold text-ink-900">Recent resumes</h2>
            <Link
              href="/dashboard/resumes"
              className="text-sm font-medium text-brand-700 underline underline-offset-4"
            >
              View all
            </Link>
          </div>
          <ul className="divide-y divide-ink-100">
            {recentResumes.map((resume) => (
              <li key={resume.id}>
                <Link
                  href={`/dashboard/resumes/${resume.id}`}
                  className="flex items-center justify-between gap-4 p-5 transition-colors hover:bg-ink-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink-900">
                      {resume.title}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-500">
                      Edited {formatDate(resume.updatedAt)}
                    </p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-ink-400" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-sm text-ink-400">
        {letterCount > 0
          ? `You have written ${letterCount} cover letter${letterCount === 1 ? '' : 's'} so far.`
          : 'You have not written any cover letters yet.'}
      </p>
    </div>
  )
}
