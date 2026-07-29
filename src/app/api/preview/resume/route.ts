import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'
import { can, getAccess } from '@/lib/entitlements'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { parseResumeData } from '@/lib/resume/schema'
import { SAMPLE_RESUME } from '@/lib/resume/sample'
import { fontStack, getTemplate } from '@/lib/resume/templates'
import { previewCacheHeaders, renderResumePng } from '@/lib/resume/preview'

/**
 * Resume preview images.
 *
 * Two modes, and the distinction is the whole anti-piracy design:
 *
 *   ?template=…   Public gallery preview. Always renders the fixed sample
 *                 resume, never anything the visitor typed, always watermarked
 *                 and always capped below print resolution.
 *
 *   ?resumeId=…   A user's own document. Requires a session, ownership of that
 *                 row, and an active plan. The watermark is dropped only when
 *                 the plan actually removes it.
 *
 * There is no request shape that returns a clean, full-resolution render of
 * user-supplied content without a paid plan behind it.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams
  const resumeId = params.get('resumeId')
  const requestedWidth = Number(params.get('w')) || undefined

  // Rasterising is CPU-bound; without a limit this endpoint is a cheap way to
  // burn through a serverless budget.
  const limit = await rateLimit(
    `preview:${clientIp(request.headers)}`,
    60,
    60,
  )
  if (!limit.ok) {
    return new Response('Too many requests', {
      status: 429,
      headers: { 'Retry-After': '60' },
    })
  }

  if (!resumeId) {
    return renderSample(params.get('template'), requestedWidth)
  }

  const user = await getCurrentUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const resume = await db.resume.findFirst({
    // Scoping by userId in the query itself means another account's id simply
    // does not match, rather than relying on a check we might forget later.
    where: { id: resumeId, userId: user.id },
    select: {
      data: true,
      templateId: true,
      accentColor: true,
      fontFamily: true,
    },
  })

  if (!resume) {
    return new Response('Not found', { status: 404 })
  }

  const access = await getAccess()

  if (!can(access, 'resume.builder')) {
    return Response.json(
      { error: 'A plan is required to preview your own resume.' },
      { status: 402 },
    )
  }

  const template = getTemplate(resume.templateId)

  // Premium templates stay locked even for subscribers on a lower tier.
  if (template.minTier > access.tier) {
    return Response.json(
      { error: 'This template requires a higher plan.' },
      { status: 402 },
    )
  }

  const png = await renderResumePng({
    data: parseResumeData(resume.data),
    layout: template.layout,
    accent: resume.accentColor,
    fontStack: fontStack(resume.fontFamily),
    width: requestedWidth,
    locked: false,
    watermark: can(access, 'resume.noWatermark')
      ? null
      : `${user.email} · PREVIEW`,
  })

  return new Response(new Uint8Array(png), {
    headers: previewCacheHeaders(false),
  })
}

async function renderSample(
  templateId: string | null,
  width: number | undefined,
): Promise<Response> {
  const template = getTemplate(templateId ?? '')

  const png = await renderResumePng({
    data: SAMPLE_RESUME,
    layout: template.layout,
    accent: template.accent,
    fontStack: fontStack('inter'),
    width,
    locked: true,
    watermark: 'CAREERFORGE  ·  SAMPLE',
  })

  return new Response(new Uint8Array(png), {
    headers: previewCacheHeaders(true),
  })
}
