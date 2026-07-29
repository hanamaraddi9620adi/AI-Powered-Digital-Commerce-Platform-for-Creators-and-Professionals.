import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { ResumeEditor } from '@/components/resume/resume-editor'
import { Paywall } from '@/components/dashboard/paywall'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import {
  can,
  exportsUsedThisPeriod,
  getAccess,
} from '@/lib/entitlements'
import { parseResumeData } from '@/lib/resume/schema'

export const metadata: Metadata = { title: 'Edit resume' }

export default async function ResumeEditorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await requireUser(`/dashboard/resumes/${id}`)
  const access = await getAccess()

  // Gate before loading or rendering any editor markup. A user without a plan
  // never receives the editor bundle at all.
  if (!can(access, 'resume.builder')) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/resumes"
          className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900"
        >
          <ArrowLeft className="size-4" />
          Back to resumes
        </Link>
        <Paywall
          title="Your work is safe — the editor needs a plan"
          description="Your resumes stay in your account. Re-subscribe to continue editing and exporting them."
        />
      </div>
    )
  }

  const resume = await db.resume.findFirst({
    where: { id, userId: user.id },
  })

  if (!resume) notFound()

  const exportLimit = access.plan?.resumeExportsMonthly ?? 0
  const used = await exportsUsedThisPeriod(user.id)
  const exportsRemaining = exportLimit < 0 ? -1 : Math.max(0, exportLimit - used)

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/resumes"
        className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition-colors hover:text-ink-900"
      >
        <ArrowLeft className="size-4" />
        Back to resumes
      </Link>

      <ResumeEditor
        resumeId={resume.id}
        initialMeta={{
          title: resume.title,
          templateId: resume.templateId,
          accentColor: resume.accentColor,
          fontFamily: resume.fontFamily,
        }}
        initialData={parseResumeData(resume.data)}
        availableTier={access.tier}
        canExport={exportLimit < 0 || exportsRemaining > 0}
        exportsRemaining={exportsRemaining}
      />
    </div>
  )
}
