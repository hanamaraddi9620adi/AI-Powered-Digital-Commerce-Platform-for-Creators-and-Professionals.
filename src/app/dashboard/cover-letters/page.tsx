import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Paywall } from '@/components/dashboard/paywall'
import { CoverLetterStudio } from '@/components/ai/cover-letter-studio'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { can, getAccess } from '@/lib/entitlements'
import { isAiReady } from '@/lib/ai/client'
import { COVER_LETTER_COST } from '@/lib/ai/cover-letter'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Cover letters' }

export default async function CoverLettersPage() {
  const user = await requireUser('/dashboard/cover-letters')
  const access = await getAccess()

  if (!can(access, 'ai.coverLetter')) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Cover letters
        </h1>
        <Paywall
          title="AI cover letters need a plan"
          description="Paste a job description and get a letter written against that specific posting, plus an honest score showing which requirements you do not yet evidence."
        />
      </div>
    )
  }

  const [resumes, history] = await Promise.all([
    db.resume.findMany({
      where: { userId: user.id, isArchived: false },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true },
    }),
    db.coverLetter.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        jobTitle: true,
        company: true,
        matchScore: true,
        createdAt: true,
      },
    }),
  ])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Cover letters
        </h1>
        <p className="mt-1.5 text-ink-500">
          Written against the actual posting, using only what is on your resume.
        </p>
      </div>

      {!isAiReady() && (
        <div className="rounded-lg bg-warning-50 p-4 text-sm text-warning-500 ring-1 ring-warning-500/20">
          AI is not configured on this deployment yet. Add an{' '}
          <code className="font-mono">ANTHROPIC_API_KEY</code> to enable it.
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="rounded-card border border-dashed border-ink-300 bg-white p-12 text-center">
          <h2 className="font-semibold text-ink-900">Create a resume first</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-500">
            The writer builds letters from a resume, so it needs one to work
            from.
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard/resumes">Go to resumes</Link>
          </Button>
        </div>
      ) : (
        <CoverLetterStudio
          resumes={resumes}
          creditCost={COVER_LETTER_COST}
          credits={user.aiCredits}
        />
      )}

      {history.length > 0 && (
        <section>
          <h2 className="font-semibold text-ink-900">Recent letters</h2>
          <ul className="mt-4 divide-y divide-ink-100 rounded-card border border-ink-200 bg-white shadow-subtle">
            {history.map((letter) => (
              <li
                key={letter.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink-900">
                    {letter.jobTitle}
                  </p>
                  <p className="text-sm text-ink-500">
                    {letter.company} · {formatDate(letter.createdAt)}
                  </p>
                </div>
                {letter.matchScore !== null && (
                  <Badge
                    variant={
                      letter.matchScore >= 75
                        ? 'success'
                        : letter.matchScore >= 50
                          ? 'warning'
                          : 'danger'
                    }
                  >
                    {letter.matchScore}% match
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
