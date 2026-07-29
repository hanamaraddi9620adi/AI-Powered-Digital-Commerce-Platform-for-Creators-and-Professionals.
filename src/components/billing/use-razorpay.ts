'use client'

import { useCallback, useEffect, useState } from 'react'

/** Minimal shape of the fields we actually use from Razorpay Checkout. */
type RazorpayResponse = {
  razorpay_payment_id: string
  razorpay_order_id?: string
  razorpay_subscription_id?: string
  razorpay_signature: string
}

type RazorpayOptions = {
  key: string
  name: string
  description?: string
  order_id?: string
  subscription_id?: string
  amount?: number
  currency?: string
  prefill?: { name?: string; email?: string }
  theme?: { color?: string }
  handler: (response: RazorpayResponse) => void
  modal?: { ondismiss?: () => void }
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void }
  }
}

const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

/**
 * Loads Razorpay Checkout on demand.
 *
 * The script is injected on first use rather than in the document head so
 * visitors who never open checkout — the overwhelming majority — do not pay
 * for it on every page load.
 */
export function useRazorpay() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.Razorpay) {
      setReady(true)
      return
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${SCRIPT_SRC}"]`,
    )

    if (existing) {
      existing.addEventListener('load', () => setReady(true))
      return
    }

    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => setReady(true)
    document.body.appendChild(script)
  }, [])

  const open = useCallback((options: RazorpayOptions) => {
    if (!window.Razorpay) {
      throw new Error('Razorpay checkout is still loading.')
    }
    new window.Razorpay(options).open()
  }, [])

  return { ready, open }
}

export type { RazorpayResponse, RazorpayOptions }
