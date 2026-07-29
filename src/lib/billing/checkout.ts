import 'server-only'
import { randomBytes } from 'node:crypto'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { razorpay } from '@/lib/razorpay/client'
import { applyPercent, planPrice, productPrice, type BillingInterval } from '@/lib/money'
import { getAccess } from '@/lib/entitlements'
import type { Currency } from '@/generated/prisma/enums'
import type { PlanModel as Plan } from '@/generated/prisma/models'

/**
 * Checkout construction.
 *
 * Everything priced here is read from the database. The client sends product
 * slugs and quantities; it never sends amounts. Trusting a client-supplied
 * price is the single most common way storefronts get robbed — a user edits
 * the request and buys a ₹2,000 bundle for ₹1.
 */

/**
 * Razorpay requires a finite billing-cycle count up front. These are set far
 * enough out to behave like "until cancelled" while still being valid.
 */
const TOTAL_CYCLES: Record<BillingInterval, number> = {
  MONTHLY: 120,
  YEARLY: 10,
}

export class CheckoutError extends Error {
  constructor(message: string, readonly code: string = 'checkout_error') {
    super(message)
    this.name = 'CheckoutError'
  }
}

function rzpPlanId(
  plan: Plan,
  currency: Currency,
  interval: BillingInterval,
): string | null {
  if (currency === 'INR') {
    return interval === 'MONTHLY'
      ? plan.rzpPlanIdInrMonthly
      : plan.rzpPlanIdInrYearly
  }
  return interval === 'MONTHLY'
    ? plan.rzpPlanIdUsdMonthly
    : plan.rzpPlanIdUsdYearly
}

export type SubscriptionCheckout = {
  razorpaySubscriptionId: string
  localSubscriptionId: string
  keyId: string
  amount: number
  currency: Currency
  planName: string
  shortUrl: string | null
}

export async function createSubscriptionCheckout(input: {
  userId: string
  userEmail: string
  userName: string | null
  planSlug: string
  currency: Currency
  interval: BillingInterval
}): Promise<SubscriptionCheckout> {
  const plan = await db.plan.findUnique({ where: { slug: input.planSlug } })

  if (!plan || !plan.isActive) {
    throw new CheckoutError('That plan is not available.', 'plan_not_found')
  }

  const externalPlanId = rzpPlanId(plan, input.currency, input.interval)
  if (!externalPlanId) {
    throw new CheckoutError(
      `The ${plan.name} plan is not yet available in ${input.currency}. Run the Razorpay plan sync script.`,
      'plan_not_synced',
    )
  }

  // Block a second subscription while one is live; upgrades go through the
  // change-plan flow so the old one is cancelled in the same operation.
  const existing = await db.subscription.findFirst({
    where: { userId: input.userId, status: { in: ['ACTIVE', 'PENDING', 'AUTHENTICATED'] } },
    select: { id: true },
  })
  if (existing) {
    throw new CheckoutError(
      'You already have an active subscription. Manage it from billing settings.',
      'already_subscribed',
    )
  }

  const created = await razorpay().subscriptions.create({
    plan_id: externalPlanId,
    total_count: TOTAL_CYCLES[input.interval],
    quantity: 1,
    customer_notify: 1,
    notes: {
      userId: input.userId,
      planSlug: plan.slug,
      currency: input.currency,
      interval: input.interval,
    },
  })

  const local = await db.subscription.create({
    data: {
      userId: input.userId,
      planId: plan.id,
      status: 'CREATED',
      currency: input.currency,
      interval: input.interval,
      rzpSubscriptionId: created.id,
      shortUrl: created.short_url ?? null,
    },
    select: { id: true },
  })

  return {
    razorpaySubscriptionId: created.id,
    localSubscriptionId: local.id,
    keyId: env.RAZORPAY_KEY_ID,
    amount: planPrice(plan, input.currency, input.interval),
    currency: input.currency,
    planName: plan.name,
    shortUrl: created.short_url ?? null,
  }
}

// ---------------------------------------------------------------------------
// One-time product orders
// ---------------------------------------------------------------------------

export type CartLine = { productSlug: string; quantity: number }

export type OrderCheckout = {
  razorpayOrderId: string
  orderId: string
  orderNumber: string
  keyId: string
  amount: number
  currency: Currency
}

function generateOrderNumber(): string {
  const now = new Date()
  const stamp = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
  ].join('')
  return `CF-${stamp}-${randomBytes(3).toString('hex').toUpperCase()}`
}

/**
 * Price a cart entirely from the database, apply any valid coupon and the
 * subscriber discount, then open a Razorpay order for the resulting total.
 */
export async function createOrderCheckout(input: {
  userId: string
  lines: CartLine[]
  currency: Currency
  couponCode?: string | null
}): Promise<OrderCheckout> {
  if (input.lines.length === 0) {
    throw new CheckoutError('Your cart is empty.', 'empty_cart')
  }

  const slugs = [...new Set(input.lines.map((l) => l.productSlug))]

  const products = await db.product.findMany({
    where: { slug: { in: slugs }, isActive: true },
  })

  if (products.length !== slugs.length) {
    throw new CheckoutError(
      'One or more items are no longer available.',
      'product_unavailable',
    )
  }

  const owned = await db.entitlement.findMany({
    where: {
      userId: input.userId,
      productId: { in: products.map((p) => p.id) },
      revokedAt: null,
    },
    select: { productId: true },
  })
  const ownedIds = new Set(owned.map((o) => o.productId))

  const purchasable = products.filter((p) => !ownedIds.has(p.id))
  if (purchasable.length === 0) {
    throw new CheckoutError(
      'You already own everything in this cart.',
      'already_owned',
    )
  }

  const items = purchasable.map((product) => {
    // Quantity is clamped: digital goods are per-account licences, so buying
    // five copies is meaningless and would just inflate the charge.
    const unitPrice = productPrice(product, input.currency)
    return {
      product,
      unitPrice,
      quantity: 1,
      lineTotal: unitPrice,
    }
  })

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)

  let discount = 0

  const access = await getAccess()
  const memberPercent = access.plan?.storeDiscountPercent ?? 0
  if (memberPercent > 0) {
    discount += applyPercent(subtotal, memberPercent)
  }

  let appliedCoupon: string | null = null
  if (input.couponCode) {
    const coupon = await db.coupon.findUnique({
      where: { code: input.couponCode.trim().toUpperCase() },
    })

    const usable =
      coupon &&
      coupon.isActive &&
      (!coupon.expiresAt || coupon.expiresAt > new Date()) &&
      (coupon.maxRedemptions === null ||
        coupon.redemptions < coupon.maxRedemptions) &&
      (coupon.minSubtotal === null || subtotal >= coupon.minSubtotal) &&
      (coupon.type === 'PERCENT' || coupon.currency === input.currency)

    if (!usable) {
      throw new CheckoutError('That coupon code is not valid.', 'invalid_coupon')
    }

    discount +=
      coupon.type === 'PERCENT'
        ? applyPercent(subtotal, coupon.value)
        : Math.min(coupon.value, subtotal)

    appliedCoupon = coupon.code
  }

  // Never let stacked discounts drive the charge below zero.
  discount = Math.min(discount, subtotal)
  const total = subtotal - discount

  if (total <= 0) {
    throw new CheckoutError(
      'This order totals zero. Please contact support to claim it.',
      'zero_total',
    )
  }

  const orderNumber = generateOrderNumber()

  const rzpOrder = await razorpay().orders.create({
    amount: total,
    currency: input.currency,
    receipt: orderNumber,
    notes: { userId: input.userId, orderNumber },
  })

  const order = await db.order.create({
    data: {
      orderNumber,
      userId: input.userId,
      status: 'PENDING',
      currency: input.currency,
      subtotal,
      discount,
      total,
      rzpOrderId: rzpOrder.id,
      couponCode: appliedCoupon,
      items: {
        create: items.map((i) => ({
          productId: i.product.id,
          titleSnapshot: i.product.title,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
        })),
      },
    },
    select: { id: true },
  })

  return {
    razorpayOrderId: rzpOrder.id,
    orderId: order.id,
    orderNumber,
    keyId: env.RAZORPAY_KEY_ID,
    amount: total,
    currency: input.currency,
  }
}
