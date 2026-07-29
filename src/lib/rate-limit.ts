import 'server-only'
import { db } from '@/lib/db'

export type RateLimitResult = {
  ok: boolean
  remaining: number
  resetAt: Date
}

/**
 * Fixed-window rate limiter backed by Postgres.
 *
 * The whole check-and-increment happens inside one `INSERT ... ON CONFLICT`
 * statement so concurrent requests cannot both read a stale count and slip past
 * the limit — a read-then-write version is trivially bypassed by firing
 * parallel requests, which is exactly what credential stuffing does.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const resetAt = new Date(Date.now() + windowSeconds * 1000)

  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt", "updatedAt")
    VALUES (${key}, 1, ${resetAt}, now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimit"."resetAt" < now() THEN 1
        ELSE "RateLimit"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "RateLimit"."resetAt" < now() THEN ${resetAt}
        ELSE "RateLimit"."resetAt"
      END,
      "updatedAt" = now()
    RETURNING "count", "resetAt"
  `

  const row = rows[0]
  if (!row) {
    // Should be unreachable; fail open rather than locking users out on a
    // storage hiccup.
    return { ok: true, remaining: limit, resetAt }
  }

  return {
    ok: row.count <= limit,
    remaining: Math.max(0, limit - row.count),
    resetAt: row.resetAt,
  }
}

/** Best-effort client IP, trusting only the proxy headers our host sets. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]!.trim()
  return headers.get('x-real-ip') ?? 'unknown'
}
