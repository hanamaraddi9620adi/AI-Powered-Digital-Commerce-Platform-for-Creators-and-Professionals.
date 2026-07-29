'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser, destroyAllSessions, createSession } from '@/lib/auth/session'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { passwordSchema } from '@/lib/validation'

export type SettingsState = {
  ok?: boolean
  error?: string
  message?: string
} | null

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
})

export async function updateProfile(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const user = await requireUser('/dashboard/settings')

  const parsed = profileSchema.safeParse({ name: formData.get('name') })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name.' }
  }

  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name },
  })

  revalidatePath('/dashboard', 'layout')
  return { ok: true, message: 'Profile updated.' }
}

const passwordChangeSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    next: passwordSchema,
    confirm: z.string(),
  })
  .refine((value) => value.next === value.confirm, {
    message: 'New passwords do not match',
    path: ['confirm'],
  })

export async function changePassword(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const user = await requireUser('/dashboard/settings')

  const parsed = passwordChangeSchema.safeParse({
    current: formData.get('current'),
    next: formData.get('next'),
    confirm: formData.get('confirm'),
  })

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Check the fields.' }
  }

  const record = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  })

  const valid = await verifyPassword(parsed.data.current, record?.passwordHash)
  if (!valid) {
    return { ok: false, error: 'Your current password is not correct.' }
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.next) },
  })

  // A password change should end every other session — that is the whole point
  // of changing it after a suspected compromise. The current device is then
  // given a fresh session so the user is not logged out of the page they are
  // standing on.
  await destroyAllSessions(user.id)
  await createSession(user.id)

  return {
    ok: true,
    message: 'Password changed. Any other devices have been signed out.',
  }
}
