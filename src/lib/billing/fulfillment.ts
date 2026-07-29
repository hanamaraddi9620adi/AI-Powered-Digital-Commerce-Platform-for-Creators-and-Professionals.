import 'server-only'
import { db } from '@/lib/db'
import { ensureMonthlyCredits } from '@/lib/entitlements'
import type { SubscriptionStatus } from '@/generated/prisma/enums'

/**
 * Turning a successful payment into access.
 *
 * Every function here is safe to call more than once with the same input.
 * Razorpay retries webhooks on any non-2xx and can deliver the same event
 * twice even on success, so "grant the thing" has to be idempotent or a single
 * retry hands out a second copy — or double-counts a sale.
 */

const STATUS_MAP: Record<string, SubscriptionStatus> = {
  created: 'CREATED',
  authenticated: 'AUTHENTICATED',
  active: 'ACTIVE',
  pending: 'PENDING',
  halted: 'HALTED',
  cancelled: 'CANCELLED',
  completed: 'COMPLETED',
  expired: 'EXPIRED',
  paused: 'PAUSED',
}

export function mapSubscriptionStatus(raw: string): SubscriptionStatus {
  return STATUS_MAP[raw?.toLowerCase()] ?? 'CREATED'
}

/** Razorpay timestamps are Unix seconds; JS wants milliseconds. */
function toDate(unixSeconds: number | null | undefined): Date | null {
  return typeof unixSeconds === 'number' ? new Date(unixSeconds * 1000) : null
}

export type RazorpaySubscriptionEntity = {
  id: string
  status: string
  current_start?: number | null
  current_end?: number | null
  ended_at?: number | null
  customer_id?: string | null
  plan_id?: string
}

/**
 * Reconcile our subscription row with Razorpay's view of it.
 *
 * Razorpay is authoritative for subscription state — our row is a cache. When
 * the two disagree, Razorpay wins.
 */
export async function syncSubscription(
  entity: RazorpaySubscriptionEntity,
): Promise<void> {
  const local = await db.subscription.findUnique({
    where: { rzpSubscriptionId: entity.id },
    include: { plan: true },
  })

  if (!local) return

  const status = mapSubscriptionStatus(entity.status)
  const endedAt = toDate(entity.ended_at)

  await db.subscription.update({
    where: { id: local.id },
    data: {
      status,
      currentPeriodStart: toDate(entity.current_start) ?? local.currentPeriodStart,
      currentPeriodEnd: toDate(entity.current_end) ?? local.currentPeriodEnd,
      rzpCustomerId: entity.customer_id ?? local.rzpCustomerId,
      endedAt,
      cancelledAt:
        status === 'CANCELLED' ? (local.cancelledAt ?? new Date()) : local.cancelledAt,
    },
  })

  // Credits are granted per calendar period and guarded by a unique
  // constraint, so repeated `subscription.charged` deliveries top up once.
  if (status === 'ACTIVE' && local.plan.aiCreditsMonthly > 0) {
    await ensureMonthlyCredits(local.userId, local.plan.aiCreditsMonthly)
  }

  // Losing a subscription should not leave stale sessions holding paid views;
  // access is recomputed per request, so nothing else is needed here.
}

/**
 * Mark an order paid and hand over what was bought.
 *
 * The PENDING guard in the UPDATE is the idempotency mechanism: whichever call
 * flips the row first does the granting, and any concurrent or replayed call
 * matches zero rows and stops.
 */
export async function fulfillOrder(input: {
  rzpOrderId: string
  rzpPaymentId: string
}): Promise<{ fulfilled: boolean; orderId?: string }> {
  const order = await db.order.findUnique({
    where: { rzpOrderId: input.rzpOrderId },
    include: { items: true },
  })

  if (!order) return { fulfilled: false }
  if (order.status === 'PAID') return { fulfilled: true, orderId: order.id }

  return db.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: { id: order.id, status: 'PENDING' },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        rzpPaymentId: input.rzpPaymentId,
      },
    })

    if (claimed.count === 0) {
      // Another delivery of the same event already fulfilled this order.
      return { fulfilled: true, orderId: order.id }
    }

    for (const item of order.items) {
      await tx.entitlement.upsert({
        where: {
          userId_productId: {
            userId: order.userId,
            productId: item.productId,
          },
        },
        create: {
          userId: order.userId,
          productId: item.productId,
          source: 'PURCHASE',
          orderId: order.id,
        },
        // Re-buying something previously refunded restores access.
        update: { revokedAt: null, orderId: order.id },
      })

      await tx.product.update({
        where: { id: item.productId },
        data: { salesCount: { increment: item.quantity } },
      })
    }

    if (order.couponCode) {
      await tx.coupon.updateMany({
        where: { code: order.couponCode },
        data: { redemptions: { increment: 1 } },
      })
    }

    return { fulfilled: true, orderId: order.id }
  })
}

export async function markOrderFailed(rzpOrderId: string): Promise<void> {
  await db.order.updateMany({
    where: { rzpOrderId, status: 'PENDING' },
    data: { status: 'FAILED' },
  })
}

/** Revoke what a refunded order granted. */
export async function refundOrder(rzpPaymentId: string): Promise<void> {
  const order = await db.order.findFirst({
    where: { rzpPaymentId },
    include: { items: true },
  })

  if (!order || order.status === 'REFUNDED') return

  await db.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'REFUNDED' },
    })

    await tx.entitlement.updateMany({
      where: {
        userId: order.userId,
        productId: { in: order.items.map((i) => i.productId) },
        orderId: order.id,
      },
      data: { revokedAt: new Date() },
    })
  })
}
