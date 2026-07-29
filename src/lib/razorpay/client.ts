import 'server-only'
import Razorpay from 'razorpay'
import { env, features } from '@/lib/env'

export class RazorpayNotConfiguredError extends Error {
  constructor() {
    super(
      'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment.',
    )
    this.name = 'RazorpayNotConfiguredError'
  }
}

let cached: Razorpay | null = null

/**
 * Lazily constructed so that importing anything in the billing tree does not
 * blow up on a deployment where keys have not been added yet. Callers that
 * need Razorpay get a clear error; pages that merely render prices do not.
 */
export function razorpay(): Razorpay {
  if (!features.razorpay) throw new RazorpayNotConfiguredError()

  cached ??= new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  })

  return cached
}

export const isRazorpayReady = () => features.razorpay
