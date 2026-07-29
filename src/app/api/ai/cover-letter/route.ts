import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'
import {
  can,
  consumeCredits,
  getAccess,
  InsufficientCreditsError,
  refundCredits,
} from '@/lib/entitlements'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { AiNotConfiguredError } from '@/lib/ai/client'
import { COVER_LETTER_COST, generateCoverLetter } from '@/lib/ai/cover-letter'
import { parseResumeData } from '@/lib/resume/schema'

const bodySchema = z.object({
  resumeId: z.string().min(1).max(40),
  jobTitle: z.string().trim().min(2).max(120),
  company: z.string().trim().min(1).max(120),
  jobDescription: z.string().trim().min(80, 'Paste the full job description').max(12_000),
  tone: z.string().trim().max(40).optional(),
})

export async function POST(request: NextRequest): Promise<Response> {
  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: 'Please log in first.' }, { status: 401 })
  }

  const access = await getAccess()

  // Gated before any model call. Free accounts do not receive a truncated
  // sample they could stitch together — they do not reach the model at all.
  if (!can(access, 'ai.coverLetter')) {
    return Response.json(
      { error: 'AI cover letters need an active plan.' },
      { status: 402 },
    )
  }

  const limit = await rateLimit(`ai:${user.id}`, 20, 3600)
  if (!limit.ok) {
    return Response.json(
      { error: 'You have hit the hourly limit for AI generations.' },
      { status: 429 },
    )
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? 'Check the form fields.' },
      { status: 400 },
    )
  }

  const { resumeId, jobTitle, company, jobDescription, tone } = parsed.data

  const resume = await db.resume.findFirst({
    where: { id: resumeId, userId: user.id },
    select: { data: true },
  })

  if (!resume) {
    return Response.json({ error: 'Resume not found.' }, { status: 404 })
  }

  // Charge first so two parallel requests cannot both spend the last credits,
  // then refund if generation fails. Users are never billed for our errors.
  let balance: number
  try {
    balance = await consumeCredits(
      user.id,
      COVER_LETTER_COST,
      `Cover letter — ${jobTitle}`,
    )
  } catch (error) {
    if (error instanceof InsufficientCreditsError) {
      return Response.json(
        {
          error: `This needs ${COVER_LETTER_COST} credits and you have ${error.available}. Credits refresh at the start of each billing period.`,
        },
        { status: 402 },
      )
    }
    throw error
  }

  try {
    const result = await generateCoverLetter({
      resume: parseResumeData(resume.data),
      jobTitle,
      company,
      jobDescription,
      tone,
    })

    const saved = await db.coverLetter.create({
      data: {
        userId: user.id,
        jobTitle,
        company,
        jobDescription,
        content: result.letter,
        matchScore: Math.round(result.matchScore),
        matchAnalysis: {
          strengths: result.strengths,
          gaps: result.gaps,
          keywordsMissing: result.keywordsMissing,
        },
        creditsUsed: COVER_LETTER_COST,
      },
      select: { id: true },
    })

    return Response.json({
      id: saved.id,
      letter: result.letter,
      matchScore: Math.round(result.matchScore),
      strengths: result.strengths,
      gaps: result.gaps,
      keywordsMissing: result.keywordsMissing,
      creditsRemaining: balance,
    })
  } catch (error) {
    await refundCredits(
      user.id,
      COVER_LETTER_COST,
      'Refund — generation failed',
    )

    if (error instanceof AiNotConfiguredError) {
      return Response.json(
        { error: 'AI features are not configured on this deployment yet.' },
        { status: 503 },
      )
    }

    const message =
      error instanceof Error ? error.message : 'Generation failed.'
    console.error('[ai/cover-letter]', error)

    return Response.json({ error: message }, { status: 502 })
  }
}
