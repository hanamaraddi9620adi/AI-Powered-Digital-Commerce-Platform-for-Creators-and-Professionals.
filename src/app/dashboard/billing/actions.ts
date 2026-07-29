'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { razorpay, RazorpayNotConfiguredError } from '@/lib/razorpay/client'

export type BillingResult = { ok: boolean; error?: string; message?: string }

/**
 * Cancel at the end of the current period.
 *
 * `cancel_at_cycle_end: 1` keeps access running until the paid period expires,
 * which is what the terms promise. Razorpay remains authoritative — we only
 * record the intent locally and let the webhook move the row to CANCELLED when
 * it actually ends.
 */
export async function cancelSubscription(): Promise<BillingResult> {
  const user = await requireUser('/dashboard/billing')

  const subscription = await db.subscription.findFirst({
    where: { userId: user.id, status: { in: ['ACTIVE', 'PENDING', 'AUTHENTICATED'] } },
    orderBy: { createdAt: 'desc' },
  })

  if (!subscription?.rzpSubscriptionId) {
    return { ok: false, error: 'No active subscription to cancel.' }
  }

  try {
    await razorpay().subscriptions.cancel(subscription.rzpSubscriptionId, true)
  } catch (error) {
    if (error instanceof RazorpayNotConfiguredError) {
      return { ok: false, error: 'Billing is not configured on this deployment.' }
    }
    console.error('[billing/cancel]', error)
    return {
      ok: false,
      error: 'Could not reach the payment provider. Please try again.',
    }
  }

  await db.subscription.update({
    where: { id: subscription.id },
    data: { cancelAtPeriodEnd: true, cancelledAt: new Date() },
  })

  revalidatePath('/dashboard/billing')

  return {
    ok: true,
    message:
      'Your subscription will not renew. You keep full access until the end of the current period.',
  }
}
