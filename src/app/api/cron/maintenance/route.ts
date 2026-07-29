import type { NextRequest } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { purgeExpiredTokens } from '@/lib/downloads'

/**
 * Scheduled housekeeping.
 *
 * Point a Vercel Cron (or any scheduler) at this daily with the CRON_SECRET as
 * a bearer token. Everything here is safe to run more than once.
 */
function authorised(request: NextRequest): boolean {
  if (!env.CRON_SECRET) return false

  const header = request.headers.get('authorization') ?? ''
  const provided = header.replace(/^Bearer\s+/i, '')

  const a = Buffer.from(provided)
  const b = Buffer.from(env.CRON_SECRET)
  if (a.length !== b.length) return false

  return timingSafeEqual(a, b)
}

export async function GET(request: NextRequest): Promise<Response> {
  if (!authorised(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()

  const [sessions, tokens, rateLimits, lapsed] = await Promise.all([
    // Expired sessions are treated as absent at read time; this reclaims rows.
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    purgeExpiredTokens(),
    db.rateLimit.deleteMany({
      where: { resetAt: { lt: new Date(now.getTime() - 86_400_000) } },
    }),
    // A subscription whose period ended well past the grace window and which
    // Razorpay never renewed should not keep sitting in ACTIVE.
    db.subscription.updateMany({
      where: {
        status: 'ACTIVE',
        currentPeriodEnd: { lt: new Date(now.getTime() - 7 * 86_400_000) },
      },
      data: { status: 'EXPIRED', endedAt: now },
    }),
  ])

  return Response.json({
    ok: true,
    ranAt: now.toISOString(),
    sessionsPurged: sessions.count,
    downloadTokensPurged: tokens,
    rateLimitRowsPurged: rateLimits.count,
    subscriptionsExpired: lapsed.count,
  })
}
