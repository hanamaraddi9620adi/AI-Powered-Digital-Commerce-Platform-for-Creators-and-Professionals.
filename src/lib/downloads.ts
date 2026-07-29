import 'server-only'
import { createHmac, randomBytes } from 'node:crypto'
import { db } from '@/lib/db'
import { env } from '@/lib/env'

/**
 * Single-use download grants.
 *
 * A purchase does not hand out a permanent URL. Each download mints a fresh
 * token that is valid once, for a few minutes, for one product and one user.
 * Only the token's HMAC is stored, so read access to the table cannot be used
 * to mint downloads, and a link copied out of the browser stops working almost
 * immediately.
 */

const TOKEN_TTL_MS = 5 * 60 * 1000

function hash(token: string): string {
  return createHmac('sha256', env.AUTH_SECRET).update(token).digest('hex')
}

export async function issueDownloadToken(input: {
  userId: string
  productId: string
}): Promise<string> {
  const token = randomBytes(32).toString('base64url')

  await db.downloadToken.create({
    data: {
      tokenHash: hash(token),
      userId: input.userId,
      productId: input.productId,
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
    },
  })

  return token
}

export type RedeemedToken =
  | { ok: true; userId: string; productId: string }
  | { ok: false; reason: 'invalid' | 'expired' | 'used' }

/**
 * Consume a token.
 *
 * The `consumedAt: null` guard lives in the UPDATE's WHERE clause so two
 * parallel requests with the same token cannot both succeed — otherwise a
 * shared link could be fanned out and used many times at once.
 */
export async function redeemDownloadToken(
  token: string,
): Promise<RedeemedToken> {
  const tokenHash = hash(token)

  const record = await db.downloadToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      productId: true,
      expiresAt: true,
      consumedAt: true,
    },
  })

  if (!record) return { ok: false, reason: 'invalid' }
  if (record.consumedAt) return { ok: false, reason: 'used' }
  if (record.expiresAt.getTime() < Date.now()) {
    return { ok: false, reason: 'expired' }
  }

  const claimed = await db.downloadToken.updateMany({
    where: { id: record.id, consumedAt: null },
    data: { consumedAt: new Date() },
  })

  if (claimed.count === 0) return { ok: false, reason: 'used' }

  return { ok: true, userId: record.userId, productId: record.productId }
}

export async function logDownload(input: {
  userId: string
  productId: string
  ip?: string | null
  userAgent?: string | null
}): Promise<void> {
  await db.downloadLog.create({
    data: {
      userId: input.userId,
      productId: input.productId,
      ip: input.ip?.slice(0, 64) ?? null,
      userAgent: input.userAgent?.slice(0, 255) ?? null,
    },
  })
}

/** Housekeeping for the scheduled maintenance job. */
export async function purgeExpiredTokens(): Promise<number> {
  const result = await db.downloadToken.deleteMany({
    where: { expiresAt: { lt: new Date(Date.now() - 86_400_000) } },
  })
  return result.count
}
