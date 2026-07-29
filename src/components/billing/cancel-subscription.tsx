'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cancelSubscription } from '@/app/dashboard/billing/actions'

export function CancelSubscription({ periodEnd }: { periodEnd: string | null }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [armed, setArmed] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  if (result?.ok) {
    return (
      <div className="flex gap-2.5 rounded-lg bg-success-50 p-3.5 text-sm text-success-500 ring-1 ring-success-500/20">
        <Check className="mt-0.5 size-4 shrink-0" />
        {result.text}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {result && !result.ok && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-lg bg-danger-50 p-3.5 text-sm text-danger-500 ring-1 ring-danger-500/20"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {result.text}
        </div>
      )}

      {armed ? (
        <div className="rounded-lg border border-ink-200 bg-ink-50 p-4">
          <p className="text-sm text-ink-700">
            You will keep full access
            {periodEnd ? ` until ${periodEnd}` : ' until the end of this period'}
            , and nothing you bought from the store is affected. Cancel anyway?
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              size="sm"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const response = await cancelSubscription()
                  setResult({
                    ok: response.ok,
                    text:
                      response.message ??
                      response.error ??
                      'Something went wrong.',
                  })
                  router.refresh()
                })
              }
            >
              {pending && <Loader2 className="animate-spin" />}
              Yes, cancel
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setArmed(false)}>
              Keep my plan
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setArmed(true)}>
          Cancel subscription
        </Button>
      )}
    </div>
  )
}
