import { createHash } from 'node:crypto'
import { db } from '@/lib/db'
import { features } from '@/lib/env'
import { verifyWebhook } from '@/lib/razorpay/signature'
import {
  fulfillOrder,
  markOrderFailed,
  refundOrder,
  syncSubscription,
  type RazorpaySubscriptionEntity,
} from '@/lib/billing/fulfillment'

/**
 * Razorpay webhook receiver.
 *
 * This endpoint is the authoritative path for granting access. The browser
 * callback after checkout is only a UX convenience — a user who closes the tab
 * mid-redirect must still get what they paid for, and a user who forges a
 * callback must not.
 */

type WebhookBody = {
  event: string
  payload: {
    subscription?: { entity: RazorpaySubscriptionEntity }
    order?: { entity: { id: string } }
    payment?: {
      entity: {
        id: string
        order_id?: string | null
        error_description?: string | null
      }
    }
    refund?: { entity: { payment_id: string } }
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!features.razorpayWebhook) {
    return Response.json(
      { error: 'Webhook secret not configured' },
      { status: 503 },
    )
  }

  // The signature covers the exact bytes Razorpay sent. Parsing to JSON and
  // re-serialising would reorder keys and change whitespace, breaking the HMAC.
  const rawBody = await request.text()
  const signature = request.headers.get('x-razorpay-signature')

  if (!signature || !verifyWebhook(rawBody, signature)) {
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  let body: WebhookBody
  try {
    body = JSON.parse(rawBody) as WebhookBody
  } catch {
    return Response.json({ error: 'Malformed payload' }, { status: 400 })
  }

  // Razorpay usually supplies an event id; fall back to a content hash so
  // deduplication still works if the header is absent.
  const eventId =
    request.headers.get('x-razorpay-event-id') ??
    createHash('sha256').update(rawBody).digest('hex')

  const already = await db.webhookEvent.findUnique({
    where: { eventId },
    select: { status: true },
  })

  if (already?.status === 'PROCESSED') {
    return Response.json({ ok: true, duplicate: true })
  }

  // Recorded as RECEIVED rather than PROCESSED so that a failure below leaves
  // the row retryable. Marking it done up front would cause Razorpay's retry
  // to be discarded as a duplicate and the event lost.
  const record = await db.webhookEvent.upsert({
    where: { eventId },
    create: {
      eventId,
      eventType: body.event ?? 'unknown',
      payload: JSON.parse(rawBody),
      status: 'RECEIVED',
    },
    update: { status: 'RECEIVED', error: null },
    select: { id: true },
  })

  try {
    const handled = await handleEvent(body)

    await db.webhookEvent.update({
      where: { id: record.id },
      data: {
        status: handled ? 'PROCESSED' : 'SKIPPED',
        processedAt: new Date(),
      },
    })

    return Response.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)

    await db.webhookEvent.update({
      where: { id: record.id },
      data: { status: 'FAILED', error: message.slice(0, 1000) },
    })

    console.error(`[razorpay-webhook] ${body.event} failed:`, error)

    // A non-2xx tells Razorpay to retry with backoff.
    return Response.json({ error: 'Processing failed' }, { status: 500 })
  }
}

/** Returns false for events we deliberately ignore. */
async function handleEvent(body: WebhookBody): Promise<boolean> {
  const { event, payload } = body

  if (event.startsWith('subscription.')) {
    const entity = payload.subscription?.entity
    if (!entity) return false
    await syncSubscription(entity)
    return true
  }

  switch (event) {
    case 'order.paid': {
      const orderId = payload.order?.entity.id
      const paymentId = payload.payment?.entity.id
      if (!orderId || !paymentId) return false
      await fulfillOrder({ rzpOrderId: orderId, rzpPaymentId: paymentId })
      return true
    }

    case 'payment.captured': {
      const payment = payload.payment?.entity
      // Subscription payments also arrive as payment.captured but carry no
      // order_id; those are handled by the subscription.* events instead.
      if (!payment?.order_id) return false
      await fulfillOrder({
        rzpOrderId: payment.order_id,
        rzpPaymentId: payment.id,
      })
      return true
    }

    case 'payment.failed': {
      const orderId = payload.payment?.entity.order_id
      if (!orderId) return false
      await markOrderFailed(orderId)
      return true
    }

    case 'refund.created':
    case 'refund.processed': {
      const paymentId = payload.refund?.entity.payment_id
      if (!paymentId) return false
      await refundOrder(paymentId)
      return true
    }

    default:
      return false
  }
}
