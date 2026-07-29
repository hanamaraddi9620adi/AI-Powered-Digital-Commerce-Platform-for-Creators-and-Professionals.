'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { useRazorpay } from '@/components/billing/use-razorpay'
import { BRAND } from '@/lib/brand'

export function SubscribeButton({
  planSlug,
  planName,
  interval,
  children,
  onFailure,
  ...buttonProps
}: {
  planSlug: string
  planName: string
  interval: 'MONTHLY' | 'YEARLY'
  onFailure?: (message: string) => void
} & ButtonProps) {
  const router = useRouter()
  const { open } = useRazorpay()
  const [busy, setBusy] = useState(false)

  async function start() {
    setBusy(true)
    try {
      const response = await fetch('/api/checkout/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planSlug, interval }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          router.push(`/signup?plan=${planSlug}`)
          return
        }
        onFailure?.(data.error ?? 'Could not start checkout.')
        return
      }

      open({
        key: data.keyId,
        name: BRAND.name,
        description: `${planName} — ${interval === 'MONTHLY' ? 'monthly' : 'yearly'}`,
        subscription_id: data.subscriptionId,
        prefill: data.prefill,
        theme: { color: '#4f46e5' },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (payment) => {
          // Confirm server-side so access unlocks without waiting for the
          // webhook. The webhook still runs and is the source of truth.
          const verify = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'subscription',
              razorpay_subscription_id: payment.razorpay_subscription_id,
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_signature: payment.razorpay_signature,
            }),
          })

          const result = await verify.json()
          router.push(result.redirect ?? '/dashboard')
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
