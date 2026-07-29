import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '@/lib/env'

/**
 * Razorpay signature verification.
 *
 * Kept as pure functions with no I/O so the exact byte-for-byte payload
 * construction can be reasoned about and tested. Getting these strings wrong
 * fails open in the worst way: payments appear to succeed while nothing is
 * actually verified.
 */

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8')
  const right = Buffer.from(b, 'utf8')
  // timingSafeEqual throws on length mismatch, which would itself leak length.
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex')
}

/**
 * One-time payments (Orders API).
 * Razorpay signs `order_id|payment_id` — in that order.
 */
export function verifyOrderPayment(input: {
  orderId: string
  paymentId: string
  signature: string
}): boolean {
  if (!env.RAZORPAY_KEY_SECRET) return false
  const expected = sign(
    `${input.orderId}|${input.paymentId}`,
    env.RAZORPAY_KEY_SECRET,
  )
  return safeEqual(expected, input.signature)
}

/**
 * Subscriptions.
 *
 * Note the operands are reversed relative to orders: Razorpay signs
 * `payment_id|subscription_id`. Using the order formula here silently rejects
 * every valid subscription payment.
 */
export function verifySubscriptionPayment(input: {
  paymentId: string
  subscriptionId: string
  signature: string
}): boolean {
  if (!env.RAZORPAY_KEY_SECRET) return false
  const expected = sign(
    `${input.paymentId}|${input.subscriptionId}`,
    env.RAZORPAY_KEY_SECRET,
  )
  return safeEqual(expected, input.signature)
}

/**
 * Webhooks are signed over the raw request body with the webhook secret, which
 * is a different secret from the API key. The body must be the exact bytes
 * received — re-serialising parsed JSON changes key order and whitespace and
 * will not match.
 */
export function verifyWebhook(rawBody: string, signature: string): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false
  const expected = sign(rawBody, env.RAZORPAY_WEBHOOK_SECRET)
  return safeEqual(expected, signature)
}
