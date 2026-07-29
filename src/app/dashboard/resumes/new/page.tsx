import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { NewResumeButton } from '@/components/resume/new-resume-button'
import { Paywall } from '@/components/dashboard/paywall'
import { requireUser } from '@/lib/auth/session'
import { can, getAccess } from '@/lib/entitlements'
import { getTemplate } from '@/lib/resume/templates'

/**
 * Landing spot for "use this template" links from the public gallery.
 *
 * Creating the row is a mutation, so it happens through a server action on
 * click rather than as a side effect of rendering — a GET that writes to the
 * database would fire on every prefetch and link preview.
 */
export default async function NewResumePage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>
}) {
  await requireUser('/dashboard/resumes/new')
  const access = await getAccess()
  const { template: requested } = await searchParams

  if (!can(access, 'resume.builder')) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          New resume
        </h1>
        <Paywall
          title="The builder opens with any plan"
          description="Preview every template in full on the templates page. Editing and exporting need an active plan."
        />
      </div>
    )
  }

  const template = getTemplate(requested ?? '')
  const locked = template.minTier > access.tier

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/resumes"
        className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition-colors hover:text-ink-900"
      >
        <ArrowLeft className="size-4" />
        Back to resumes
      </Link>

      <div className="rounded-card border border-ink-200 bg-white p-8 shadow-subtle">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Start with {template.name}
        </h1>
        <p className="mt-2 max-w-lg leading-relaxed text-ink-600">
          {template.description}
        </p>

        <div className="mt-6">
          {locked ? (
            <Paywall
              title={`${template.name} needs a higher plan`}
              description="Upgrade to unlock this template, or pick one included with your current plan."
            />
          ) : (
            <NewResumeButton
              templateId={template.id}
              label={`Create with ${template.name}`}
              size="lg"
            />
          )}
        </div>
      </div>
    </div>
  )
}
