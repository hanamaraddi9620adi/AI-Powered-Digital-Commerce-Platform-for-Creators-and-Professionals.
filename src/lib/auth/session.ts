import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createHmac, randomBytes } from 'node:crypto'
import { db } from '@/lib/db'
import { env, isProduction } from '@/lib/env'
import { clientIp } from '@/lib/rate-limit'
import type { Role } from '@/generated/prisma/enums'

const COOKIE_NAME = 'cf_session'
const TTL_DAYS = 30

export type SessionUser = {
  id: string
  email: string
  name: string | null
  image: string | null
  role: Role
  aiCredits: number
  emailVerified: Date | null
  preferredCurrency: 'INR' | 'USD' | null
  countryCode: string | null
}

/**
 * Sessions are opaque random tokens, not JWTs.
 *
 * The database stores an HMAC of the token rather than the token itself, so
 * read access to the session table still does not yield anything replayable.
 * The trade-off versus a stateless JWT is one indexed lookup per request, and
 * in exchange we can revoke instantly — which matters when a subscription
 * lapses or a password changes.
 */
function hashToken(token: string): string {
  return createHmac('sha256', env.AUTH_SECRET).update(token).digest('hex')
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + TTL_DAYS * 86_400_000)
  const requestHeaders = await headers()

  await db.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt,
      userAgent: requestHeaders.get('user-agent')?.slice(0, 255) ?? null,
      ip: clientIp(requestHeaders).slice(0, 64),
    },
  })

  const store = await cookies()
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function destroySession(): Promise<void> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value

  if (token) {
    await db.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => undefined)
  }

  store.delete(COOKIE_NAME)
}

/** Invalidate every session for a user — used after a password change. */
export async function destroyAllSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } })
}

/**
 * Resolve the signed-in user, or null.
 *
 * Wrapped in React's `cache` so that a page calling this in the layout, the
 * page body and three components still performs a single query per request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          role: true,
          aiCredits: true,
          emailVerified: true,
          preferredCurrency: true,
          countryCode: true,
        },
      },
    },
  })

  if (!session) return null

  // Expired rows are swept by the maintenance job; treat them as absent here
  // rather than deleting, because Server Components may not mutate cookies.
  if (session.expiresAt.getTime() < Date.now()) return null

  return session.user
})

/** For pages: bounce to login, preserving where the user was headed. */
export async function requireUser(returnTo?: string): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    const target = returnTo ? `?next=${encodeURIComponent(returnTo)}` : ''
    redirect(`/login${target}`)
  }
  return user
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser('/admin')
  if (user.role !== 'ADMIN') redirect('/dashboard')
  return user
}
