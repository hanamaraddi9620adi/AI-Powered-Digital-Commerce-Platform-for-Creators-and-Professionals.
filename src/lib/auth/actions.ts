'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { createSession, destroySession } from '@/lib/auth/session'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { fieldErrors, loginSchema, signupSchema } from '@/lib/validation'

export type AuthState = {
  error?: string
  fields?: Record<string, string>
} | null

/** Only allow same-origin relative paths, so ?next= cannot become an open redirect. */
function safeReturnTo(value: FormDataEntryValue | null): string {
  const raw = typeof value === 'string' ? value : ''
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw
  return '/dashboard'
}

export async function signupAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signupSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) {
    return { error: 'Please fix the highlighted fields.', fields: fieldErrors(parsed.error) }
  }

  const ip = clientIp(await headers())
  const limit = await rateLimit(`signup:${ip}`, 5, 3600)
  if (!limit.ok) {
    return { error: 'Too many sign-up attempts. Try again in an hour.' }
  }

  const { name, email, password } = parsed.data

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  })

  if (existing) {
    // Deliberately worded so it does not confirm whether the address is
    // registered to someone else.
    return {
      error: 'That email cannot be used to sign up. Try logging in instead.',
      fields: { email: 'Already in use' },
    }
  }

  const user = await db.user.create({
    data: { name, email, passwordHash: await hashPassword(password) },
    select: { id: true },
  })

  await createSession(user.id)

  // redirect() signals by throwing, so it must sit outside any try/catch.
  redirect(safeReturnTo(formData.get('next')))
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) {
    return { error: 'Enter your email and password.', fields: fieldErrors(parsed.error) }
  }

  const { email, password } = parsed.data
  const ip = clientIp(await headers())

  // Limit per IP and per account: the first stops one host spraying many
  // accounts, the second stops a botnet grinding one account.
  const byIp = await rateLimit(`login:ip:${ip}`, 10, 900)
  const byAccount = await rateLimit(`login:acct:${email}`, 8, 900)
  if (!byIp.ok || !byAccount.ok) {
    return { error: 'Too many attempts. Please wait a few minutes and try again.' }
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  })

  // Runs a bcrypt comparison even when there is no such user, so response time
  // does not reveal which addresses are registered.
  const valid = await verifyPassword(password, user?.passwordHash)

  if (!user || !valid) {
    return { error: 'Email or password is incorrect.' }
  }

  await createSession(user.id)

  redirect(safeReturnTo(formData.get('next')))
}

export async function logoutAction(): Promise<void> {
  await destroySession()
  redirect('/')
}
