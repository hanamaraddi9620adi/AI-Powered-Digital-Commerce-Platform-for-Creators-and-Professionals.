import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { getRequestCurrency } from '@/lib/currency'
import { createSubscriptionCheckout, CheckoutError } from '@/lib/billing/checkout'
import { RazorpayNotConfiguredError } from '@/lib/razorpay/client'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { intervalSchema } from '@/lib/validation'

const bodySchema = z.object({
  planSlug: z.string().min(1).max(40),
  interval: intervalSchema,
})

export async function POST(request: NextRequest): Promise<Response> {
  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: 'Please log in first.' }, { status: 401 })
  }

  const limit = await rateLimit(`checkout:${clientIp(request.headers)}`, 20, 300)
  if (!limit.ok) {
    return Response.json(
      { error: 'Too many checkout attempts. Try again shortly.' },
      { status: 429 },
    )
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: 'Invalid request.' }, { status: 400 })
  }

  // Currency comes from the server-resolved preference, never the request
  // body — otherwise a user could ask to be billed ₹199 for a $29 plan.
  const currency = await getRequestCurrency()

  try {
    const checkout = await createSubscriptionCheckout({
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      planSlug: parsed.data.planSlug,
      currency,
      interval: parsed.data.interval,
    })

    return Response.json({
      subscriptionId: checkout.razorpaySubscriptionId,
      keyId: checkout.keyId,
      amount: checkout.amount,
      currency: checkout.currency,
      planName: checkout.planName,
      prefill: { name: user.name ?? '', email: user.email },
    })
  } catch (error) {
    if (error instanceof RazorpayNotConfiguredError) {
      return Response.json(
        { error: 'Payments are not configured on this deployment yet.' },
        { status: 503 },
      )
    }
    if (error instanceof CheckoutError) {
      return Response.json({ error: error.message, code: error.code }, { status: 400 })
    }
    console.error('[checkout/subscription]', error)
    return Response.json({ error: 'Could not start checkout.' }, { status: 500 })
  }
}
