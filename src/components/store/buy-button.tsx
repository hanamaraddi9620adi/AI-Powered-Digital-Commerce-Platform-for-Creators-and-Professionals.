'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { useRazorpay } from '@/components/billing/use-razorpay'
import { BRAND } from '@/lib/brand'

export function BuyButton({
  slug,
  title,
  children,
  onFailure,
  ...buttonProps
}: {
  slug: string
  title: string
  onFailure?: (message: string) => void
} & ButtonProps) {
  const router = useRouter()
  const { open } = useRazorpay()
  const [busy, setBusy] = useState(false)

  async function start() {
    setBusy(true)
    try {
      const response = await fetch('/api/checkout/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slugs: [slug] }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          router.push(`/signup?next=${encodeURIComponent(`/store/${slug}`)}`)
          return
        }
        onFailure?.(data.error ?? 'Could not start checkout.')
        return
      }

      open({
        key: data.keyId,
        name: BRAND.name,
        description: title,
        order_id: data.orderId,
        amount: data.amount,
        currency: data.currency,
        prefill: data.prefill,
        theme: { color: '#4f46e5' },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (payment) => {
          const verify = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'order',
              razorpay_order_id: payment.razorpay_order_id,
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_signature: payment.razorpay_signature,
            }),
          })

          const result = await verify.json()
          router.push(result.redirect ?? '/dashboard/library')
          router.refresh()
        },
      })
    } catch {
      onFailure?.('Something went wrong starting checkout.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button {...buttonProps} onClick={start} disabled={busy}>
      {busy && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  )
}
