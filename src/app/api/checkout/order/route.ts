import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { getRequestCurrency } from '@/lib/currency'
import { createOrderCheckout, CheckoutError } from '@/lib/billing/checkout'
import { RazorpayNotConfiguredError } from '@/lib/razorpay/client'
import { clientIp, rateLimit } from '@/lib/rate-limit'

const bodySchema = z.object({
  // The client sends what it wants to buy, never what it costs.
  slugs: z.array(z.string().min(1).max(80)).min(1).max(25),
  couponCode: z.string().max(40).optional().nullable(),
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

  const currency = await getRequestCurrency()

  try {
    const checkout = await createOrderCheckout({
      userId: user.id,
      lines: parsed.data.slugs.map((slug) => ({ productSlug: slug, quantity: 1 })),
      currency,
      couponCode: parsed.data.couponCode ?? null,
    })

    return Response.json({
      orderId: checkout.razorpayOrderId,
      orderNumber: checkout.orderNumber,
      keyId: checkout.keyId,
      amount: checkout.amount,
      currency: checkout.currency,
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
    console.error('[checkout/order]', error)
    return Response.json({ error: 'Could not start checkout.' }, { status: 500 })
  }
}
