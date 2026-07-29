import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Paywall } from '@/components/dashboard/paywall'
import { ResumeActions } from '@/components/resume/resume-actions'
import { NewResumeButton } from '@/components/resume/new-resume-button'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { can, getAccess } from '@/lib/entitlements'
import { getTemplate } from '@/lib/resume/templates'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Resumes' }

export default async function ResumesPage() {
  const user = await requireUser('/dashboard/resumes')
  const access = await getAccess()

  // The builder is gated here, before any editor markup is produced. An
  // unsubscribed user does not receive a hidden editor — they receive a
  // different page.
  if (!can(access, 'resume.builder')) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Resumes
        </h1>
        <Paywall
          title="The builder opens with any plan"
          description="You can preview every template in full on the templates page. Editing, exporting and ATS scoring need an active plan — the cheapest one costs less than a coffee."
        />
      </div>
    )
  }

  const resumes = await db.resume.findMany({
    where: { userId: user.id, isArchived: false },
    orderBy: { updatedAt: 'desc' },
  })

  const limit = access.plan?.maxResumes ?? 0
  const atLimit = limit >= 0 && resumes.length >= limit

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
            Resumes
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {limit < 0
              ? `${resumes.length} saved · unlimited on ${access.plan?.name}`
              : `${resumes.length} of ${limit} used on ${access.plan?.name}`}
          </p>
        </div>

        {atLimit ? (
          <Link
            href="/pricing"
            className="text-sm font-medium text-brand-700 underline underline-offset-4"
          >
            At your limit — upgrade for more
          </Link>
        ) : (
          <NewResumeButton />
        )}
      </div>

      {resumes.length === 0 ? (
        <div className="rounded-card border border-dashed border-ink-300 bg-white p-12 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-ink-100 text-ink-400">
            <FileText className="size-5" />
          </span>
          <h2 className="mt-4 font-semibold text-ink-900">No resumes yet</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-500">
            Start from any template — you can switch layouts at any time without
            losing your content.
          </p>
          <div className="mt-6 flex justify-center">
            <NewResumeButton label="Create your first resume" />
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {resumes.map((resume) => {
            const template = getTemplate(resume.templateId)
            return (
              <div
                key={resume.id}
                className="group rounded-card border border-ink-200 bg-white p-3 shadow-subtle transition-shadow hover:shadow-raised"
              >
                <Link href={`/dashboard/resumes/${resume.id}`}>
                  <div className="preview-canvas overflow-hidden rounded-lg ring-1 ring-ink-200">
                    <Image
                      // Keyed on updatedAt so the thumbnail refreshes after an
                      // edit instead of serving a stale render.
                      src={`/api/preview/resume?resumeId=${resume.id}&w=420&v=${resume.updatedAt.getTime()}`}
                      alt={resume.title}
                      width={420}
                      height={594}
                      unoptimized
                      className="w-full"
                    />
                  </div>
                </Link>

                <div className="flex items-start justify-between gap-2 px-1 pt-3">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/resumes/${resume.id}`}
                      className="block truncate font-medium text-ink-900 hover:text-brand-700"
                    >
                      {resume.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-400">
                      {template.name} · {formatDate(resume.updatedAt)}
                    </p>
                  </div>
                  <ResumeActions id={resume.id} isArchived={false} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!can(access, 'resume.noWatermark') && (
        <p className="text-sm text-ink-400">
          <Badge variant="neutral" className="mr-1.5">
            Note
          </Badge>
          Your plan renders previews with a watermark. Exports are clean.
        </p>
      )}
    </div>
  )
}
