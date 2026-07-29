'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { can, getAccess } from '@/lib/entitlements'
import {
  emptyResumeData,
  parseResumeData,
  resumeDataSchema,
} from '@/lib/resume/schema'
import { DEFAULT_TEMPLATE_ID, getTemplate } from '@/lib/resume/templates'

/**
 * Resume mutations.
 *
 * Every action re-resolves the caller's plan server-side. The client is never
 * asked whether it is allowed to do something, and the resume id is always
 * scoped by userId in the query itself so another account's id simply matches
 * nothing.
 */

export type ActionResult = { ok: boolean; error?: string }

async function assertBuilderAccess() {
  const access = await getAccess()
  if (!can(access, 'resume.builder')) {
    return { access, error: 'An active plan is required to use the builder.' }
  }
  return { access, error: null }
}

export async function createResume(templateId?: string): Promise<never | ActionResult> {
  const user = await requireUser('/dashboard/resumes')
  const { access, error } = await assertBuilderAccess()
  if (error) return { ok: false, error }

  const template = getTemplate(templateId ?? DEFAULT_TEMPLATE_ID)

  if (template.minTier > access.tier) {
    return { ok: false, error: `${template.name} needs a higher plan.` }
  }

  const limit = access.plan?.maxResumes ?? 0
  if (limit >= 0) {
    const existing = await db.resume.count({
      where: { userId: user.id, isArchived: false },
    })
    if (existing >= limit) {
      return {
        ok: false,
        error: `Your plan allows ${limit} resume${limit === 1 ? '' : 's'}. Archive one or upgrade.`,
      }
    }
  }

  const resume = await db.resume.create({
    data: {
      userId: user.id,
      title: 'Untitled resume',
      templateId: template.id,
      accentColor: template.accent,
      data: emptyResumeData(),
    },
    select: { id: true },
  })

  revalidatePath('/dashboard/resumes')
  redirect(`/dashboard/resumes/${resume.id}`)
}

const updateSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().trim().min(1).max(120).optional(),
  templateId: z.string().max(40).optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Accent must be a hex colour')
    .optional(),
  fontFamily: z.string().max(40).optional(),
  data: resumeDataSchema.optional(),
})

export async function updateResume(
  input: z.input<typeof updateSchema>,
): Promise<ActionResult> {
  const user = await requireUser()
  const { access, error } = await assertBuilderAccess()
  if (error) return { ok: false, error }

  const parsed = updateSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Some fields were not valid and were not saved.' }
  }

  const { id, ...fields } = parsed.data

  const owned = await db.resume.findFirst({
    where: { id, userId: user.id },
    select: { id: true },
  })
  if (!owned) return { ok: false, error: 'Resume not found.' }

  if (fields.templateId) {
    const template = getTemplate(fields.templateId)
    if (template.minTier > access.tier) {
      return { ok: false, error: `${template.name} needs a higher plan.` }
    }
    // Normalise so an unknown id cannot be persisted.
    fields.templateId = template.id
  }

  await db.resume.update({
    where: { id },
    data: {
      ...fields,
      ...(fields.data ? { data: fields.data } : {}),
    },
  })

  revalidatePath(`/dashboard/resumes/${id}`)
  revalidatePath('/dashboard/resumes')
  return { ok: true }
}

export async function duplicateResume(id: string): Promise<ActionResult> {
  const user = await requireUser()
  const { access, error } = await assertBuilderAccess()
  if (error) return { ok: false, error }

  const source = await db.resume.findFirst({
    where: { id, userId: user.id },
  })
  if (!source) return { ok: false, error: 'Resume not found.' }

  const limit = access.plan?.maxResumes ?? 0
  if (limit >= 0) {
    const existing = await db.resume.count({
      where: { userId: user.id, isArchived: false },
    })
    if (existing >= limit) {
      return { ok: false, error: `Your plan allows ${limit} resumes.` }
    }
  }

  await db.resume.create({
    data: {
      userId: user.id,
      title: `${source.title} (copy)`,
      templateId: source.templateId,
      accentColor: source.accentColor,
      fontFamily: source.fontFamily,
      data: parseResumeData(source.data),
    },
  })

  revalidatePath('/dashboard/resumes')
  return { ok: true }
}

export async function archiveResume(id: string): Promise<ActionResult> {
  const user = await requireUser()

  // Archiving stays available without a plan so a lapsed user can still tidy
  // up and free a slot before resubscribing.
  const result = await db.resume.updateMany({
    where: { id, userId: user.id },
    data: { isArchived: true },
  })

  if (result.count === 0) return { ok: false, error: 'Resume not found.' }

  revalidatePath('/dashboard/resumes')
  return { ok: true }
}

export async function restoreResume(id: string): Promise<ActionResult> {
  const user = await requireUser()
  const result = await db.resume.updateMany({
    where: { id, userId: user.id },
    data: { isArchived: false },
  })
  if (result.count === 0) return { ok: false, error: 'Resume not found.' }
  revalidatePath('/dashboard/resumes')
  return { ok: true }
}

export async function deleteResume(id: string): Promise<ActionResult> {
  const user = await requireUser()
  const result = await db.resume.deleteMany({ where: { id, userId: user.id } })
  if (result.count === 0) return { ok: false, error: 'Resume not found.' }
  revalidatePath('/dashboard/resumes')
  return { ok: true }
}
