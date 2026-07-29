import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'
import { can, consumeExport, getAccess } from '@/lib/entitlements'
import { parseResumeData } from '@/lib/resume/schema'
import { getTemplate } from '@/lib/resume/templates'
import { renderResumePdf } from '@/lib/resume/pdf'

/**
 * Paid PDF export.
 *
 * POST rather than GET because it has side effects — it consumes one of the
 * plan's monthly exports. The quota is claimed before the document is
 * rendered, and the whole check runs server-side; there is no client flag that
 * can be flipped to bypass it.
 */
export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params

  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: 'Please log in first.' }, { status: 401 })
  }

  const access = await getAccess()

  if (!can(access, 'resume.export')) {
    return Response.json(
      { error: 'Exporting requires an active plan.' },
      { status: 402 },
    )
  }

  const resume = await db.resume.findFirst({
    where: { id, userId: user.id },
  })

  if (!resume) {
    return Response.json({ error: 'Resume not found.' }, { status: 404 })
  }

  const template = getTemplate(resume.templateId)
  if (template.minTier > access.tier) {
    return Response.json(
      { error: 'This template requires a higher plan.' },
      { status: 402 },
    )
  }

  const allowed = await consumeExport(
    user.id,
    access.plan?.resumeExportsMonthly ?? 0,
  )

  if (!allowed) {
    return Response.json(
      {
        error:
          'You have used every export on your plan this month. Upgrade for unlimited exports.',
      },
      { status: 429 },
    )
  }

  const pdf = await renderResumePdf({
    data: parseResumeData(resume.data),
    accent: resume.accentColor,
    family: resume.fontFamily,
    title: resume.title,
  })

  await db.resume.update({
    where: { id: resume.id },
    data: { lastExportedAt: new Date() },
  })

  const filename = `${resume.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'resume'}.pdf`

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      // A user's resume must never be held in a shared cache.
      'Cache-Control': 'private, no-store',
    },
  })
}
