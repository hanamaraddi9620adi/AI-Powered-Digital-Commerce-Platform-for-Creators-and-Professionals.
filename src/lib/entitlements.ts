import 'server-only'
import { cache } from 'react'
import { db } from '@/lib/db'
import { getCurrentUser, type SessionUser } from '@/lib/auth/session'
// Prisma 7 suffixes generated row types with `Model`.
import type {
  PlanModel as Plan,
  SubscriptionModel as Subscription,
} from '@/generated/prisma/models'

/**
 * The single source of truth for "is this user allowed to do this".
 *
 * Every gated route, server action and render path resolves access through
 * here. Nothing about a user's plan is ever trusted from the client, and
 * nothing gated is sent to the browser and then hidden with CSS — if a check
 * here fails, the data is never put in the response at all.
 */

/** Free / signed-out. Plans start at tier 1. */
export const FREE_TIER = 0

/**
 * Days of continued access after a failed renewal while Razorpay retries.
 * Cutting a paying customer off the instant a bank declines a card creates
 * more support load than it prevents abuse.
 */
const GRACE_DAYS = 3

export type Access = {
  user: SessionUser | null
  plan: Plan | null
  subscription: Subscription | null
  tier: number
  isSignedIn: boolean
  isSubscriber: boolean
}

function isLive(sub: Subscription): boolean {
  const now = Date.now()

  if (sub.status === 'ACTIVE') {
    return !sub.currentPeriodEnd || sub.currentPeriodEnd.getTime() > now
  }

  if (sub.status === 'PENDING') {
    if (!sub.currentPeriodEnd) return true
    return sub.currentPeriodEnd.getTime() + GRACE_DAYS * 86_400_000 > now
  }

  return false
}

/**
 * Resolve the caller's plan. Cached per request so a page that checks access in
 * a layout, the page and several components still issues one query.
 */
export const getAccess = cache(async (): Promise<Access> => {
  const user = await getCurrentUser()

  if (!user) {
    return {
      user: null,
      plan: null,
      subscription: null,
      tier: FREE_TIER,
      isSignedIn: false,
      isSubscriber: false,
    }
  }

  const subscriptions = await db.subscription.findMany({
    where: { userId: user.id, status: { in: ['ACTIVE', 'PENDING'] } },
    include: { plan: true },
    orderBy: { createdAt: 'desc' },
  })

  // A user can briefly hold more than one subscription row (an upgrade before
  // the old one is cancelled). Honour the most generous one.
  const live = subscriptions.filter(isLive)
  const best = live.reduce<(typeof live)[number] | null>(
    (acc, s) => (!acc || s.plan.tier > acc.plan.tier ? s : acc),
    null,
  )

  return {
    user,
    plan: best?.plan ?? null,
    subscription: best ?? null,
    tier: best?.plan.tier ?? FREE_TIER,
    isSignedIn: true,
    isSubscriber: Boolean(best),
  }
})

// ---------------------------------------------------------------------------
// Feature gates
// ---------------------------------------------------------------------------

export type Feature =
  | 'resume.builder'
  | 'resume.export'
  | 'resume.premiumTemplates'
  | 'resume.noWatermark'
  | 'ai.coverLetter'
  | 'portfolio.create'
  | 'portfolio.customDomain'
  | 'store.memberDiscount'

export function can(access: Access, feature: Feature): boolean {
  const { plan, tier } = access

  switch (feature) {
    case 'resume.builder':
      return tier >= 1
    case 'resume.export':
      return tier >= 1 && (plan?.resumeExportsMonthly ?? 0) !== 0
    case 'resume.premiumTemplates':
      return Boolean(plan?.allowsPremiumTemplates)
    case 'resume.noWatermark':
      return Boolean(plan?.removesWatermark)
    case 'ai.coverLetter':
      return tier >= 1 && (plan?.aiCreditsMonthly ?? 0) !== 0
    case 'portfolio.create':
      return (plan?.maxPortfolios ?? 0) !== 0
    case 'portfolio.customDomain':
      return Boolean(plan?.allowsCustomDomain)
    case 'store.memberDiscount':
      return (plan?.storeDiscountPercent ?? 0) > 0
    default:
      return false
  }
}

/** Thrown by the require* helpers; API routes map this to HTTP 402. */
export class PaywallError extends Error {
  constructor(
    readonly feature: Feature,
    message = 'This feature requires an active plan.',
  ) {
    super(message)
    this.name = 'PaywallError'
  }
}

export async function requireFeature(feature: Feature): Promise<Access> {
  const access = await getAccess()
  if (!can(access, feature)) throw new PaywallError(feature)
  return access
}

// ---------------------------------------------------------------------------
// Metered quotas
// ---------------------------------------------------------------------------

/** Billing-period bucket key, e.g. "2026-07". */
export function currentPeriodKey(at: Date = new Date()): string {
  return `${at.getUTCFullYear()}-${String(at.getUTCMonth() + 1).padStart(2, '0')}`
}

export class InsufficientCreditsError extends Error {
  constructor(readonly required: number, readonly available: number) {
    super(`Needs ${required} credits, ${available} available.`)
    this.name = 'InsufficientCreditsError'
  }
}

/**
 * Spend AI credits, or fail without spending any.
 *
 * The balance guard lives in the UPDATE's WHERE clause, so two concurrent
 * requests cannot both read the same balance and each pass the check. A
 * read-then-write version would let a user double-spend their last credit by
 * clicking twice.
 */
export async function consumeCredits(
  userId: string,
  amount: number,
  reason: string,
): Promise<number> {
  if (amount <= 0) throw new Error('Credit amount must be positive')

  return db.$transaction(async (tx) => {
    const updated = await tx.user.updateMany({
      where: { id: userId, aiCredits: { gte: amount } },
      data: { aiCredits: { decrement: amount } },
    })

    if (updated.count === 0) {
      const current = await tx.user.findUnique({
        where: { id: userId },
        select: { aiCredits: true },
      })
      throw new InsufficientCreditsError(amount, current?.aiCredits ?? 0)
    }

    const after = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { aiCredits: true },
    })

    await tx.creditLedger.create({
      data: { userId, delta: -amount, reason, balanceAfter: after.aiCredits },
    })

    return after.aiCredits
  })
}

/** Return credits after a failed generation so users are not charged for our errors. */
export async function refundCredits(
  userId: string,
  amount: number,
  reason: string,
): Promise<void> {
  if (amount <= 0) return

  await db.$transaction(async (tx) => {
    const after = await tx.user.update({
      where: { id: userId },
      data: { aiCredits: { increment: amount } },
      select: { aiCredits: true },
    })

    await tx.creditLedger.create({
      data: { userId, delta: amount, reason, balanceAfter: after.aiCredits },
    })
  })
}

/**
 * Top up a subscriber's monthly credit allowance.
 *
 * The CreditGrant unique constraint on (userId, periodKey) is what makes this
 * safe to call on every page load: the second call in a period hits the
 * constraint and does nothing, so credits cannot be farmed by refreshing.
 */
export async function ensureMonthlyCredits(
  userId: string,
  monthlyAmount: number,
  at: Date = new Date(),
): Promise<void> {
  if (monthlyAmount <= 0) return

  const periodKey = currentPeriodKey(at)

  const alreadyGranted = await db.creditGrant.findUnique({
    where: { userId_periodKey: { userId, periodKey } },
    select: { id: true },
  })
  if (alreadyGranted) return

  try {
    await db.$transaction(async (tx) => {
      await tx.creditGrant.create({
        data: { userId, periodKey, amount: monthlyAmount },
      })

      const after = await tx.user.update({
        where: { id: userId },
        data: { aiCredits: { increment: monthlyAmount } },
        select: { aiCredits: true },
      })

      await tx.creditLedger.create({
        data: {
          userId,
          delta: monthlyAmount,
          reason: `Monthly allowance (${periodKey})`,
          balanceAfter: after.aiCredits,
        },
      })
    })
  } catch (error) {
    // Lost the race against a concurrent request for the same period. The
    // other one granted the credits, so there is nothing to do.
    if (isUniqueViolation(error)) return
    throw error
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  )
}

/**
 * Record one export against the monthly quota.
 *
 * Returns false when the user is already at their limit. The counter and the
 * limit check are a single statement for the same concurrency reason as
 * credits. `limit < 0` means unlimited.
 */
export async function consumeExport(
  userId: string,
  limit: number,
): Promise<boolean> {
  if (limit < 0) return true
  if (limit === 0) return false

  const periodKey = currentPeriodKey()

  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "ExportUsage" ("id", "userId", "periodKey", "count", "updatedAt")
    VALUES (gen_random_uuid()::text, ${userId}, ${periodKey}, 1, now())
    ON CONFLICT ("userId", "periodKey") DO UPDATE SET
      "count" = "ExportUsage"."count" + 1,
      "updatedAt" = now()
    RETURNING "count"
  `

  return (rows[0]?.count ?? Number.MAX_SAFE_INTEGER) <= limit
}

export async function exportsUsedThisPeriod(userId: string): Promise<number> {
  const row = await db.exportUsage.findUnique({
    where: { userId_periodKey: { userId, periodKey: currentPeriodKey() } },
    select: { count: true },
  })
  return row?.count ?? 0
}

// ---------------------------------------------------------------------------
// Product ownership
// ---------------------------------------------------------------------------

/**
 * Whether a user may download a product — either they bought it, or their plan
 * tier includes it.
 */
export async function ownsProduct(
  productId: string,
  productIncludedInTier: number | null,
): Promise<boolean> {
  const access = await getAccess()
  if (!access.user) return false

  if (productIncludedInTier !== null && access.tier >= productIncludedInTier) {
    return true
  }

  const entitlement = await db.entitlement.findUnique({
    where: { userId_productId: { userId: access.user.id, productId } },
    select: { revokedAt: true },
  })

  return Boolean(entitlement && !entitlement.revokedAt)
}

/** Product ids the user owns outright, for badging the store listing. */
export async function ownedProductIds(userId: string): Promise<Set<string>> {
  const rows = await db.entitlement.findMany({
    where: { userId, revokedAt: null },
    select: { productId: true },
  })
  return new Set(rows.map((r) => r.productId))
}
