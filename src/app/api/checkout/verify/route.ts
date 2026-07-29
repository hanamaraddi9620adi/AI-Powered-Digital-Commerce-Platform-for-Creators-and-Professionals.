import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import {
  verifyOrderPayment,
  verifySubscriptionPayment,
} from '@/lib/razorpay/signature'
import { fulfillOrder, syncSubscription } from '@/lib/billing/fulfillment'
import { razorpay } from '@/lib/razorpay/client'

/**
 * Post-checkout confirmation.
 *
 * This exists so the user sees their purchase unlocked immediately instead of
 * waiting on webhook delivery. It is *not* the security boundary — the
 * signature is verified here, but the webhook remains the authoritative path,
 * and both funnel into the same idempotent fulfilment functions. If this
 * request never arrives because the user closed the tab, the webhook still
 * grants access.
 */
const bodySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('order'),
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
  }),
  z.object({
    type: z.literal('subscription'),
    razorpay_subscription_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
  }),
])

export async function POST(request: NextRequest): Promise<Response> {
  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: 'Please log in first.' }, { status: 401 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const payload = parsed.data

  if (payload.type === 'order') {
    const valid = verifyOrderPayment({
      orderId: payload.razorpay_order_id,
      paymentId: payload.razorpay_payment_id,
      signature: payload.razorpay_signature,
    })

    if (!valid) {
      return Response.json({ error: 'Signature check failed.' }, { status: 400 })
    }

    await fulfillOrder({
      rzpOrderId: payload.razorpay_order_id,
      rzpPaymentId: payload.razorpay_payment_id,
    })

    return Response.json({ ok: true, redirect: '/dashboard/library' })
  }

  const valid = verifySubscriptionPayment({
    paymentId: payload.razorpay_payment_id,
    subscriptionId: payload.razorpay_subscription_id,
    signature: payload.razorpay_signature,
  })

  if (!valid) {
    return Response.json({ error: 'Signature check failed.' }, { status: 400 })
  }

  // Read the subscription back from Razorpay rather than trusting the client's
  // claim about its state.
  const remote = await razorpay().subscriptions.fetch(
    payload.razorpay_subscription_id,
  )

  await syncSubscription({
    id: remote.id,
    status: remote.status,
    current_start: remote.current_start ?? null,
    current_end: remote.current_end ?? null,
    ended_at: remote.ended_at ?? null,
    customer_id: remote.customer_id ?? null,
  })

  return Response.json({ ok: true, redirect: '/dashboard' })
}
