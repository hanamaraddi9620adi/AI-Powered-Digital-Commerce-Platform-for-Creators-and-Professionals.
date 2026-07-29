'use client'

import { useState, useTransition } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { createResume } from '@/app/dashboard/resumes/actions'

export function NewResumeButton({
  templateId,
  label = 'New resume',
  onFailure,
  ...buttonProps
}: {
  templateId?: string
  label?: string
  onFailure?: (message: string) => void
} & ButtonProps) {
  const [pending, startTransition] = useTransition()
  const [localError, setLocalError] = useState<string | null>(null)

  return (
    <>
      <Button
        {...buttonProps}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            // On success this redirects, so control never returns here.
            const result = await createResume(templateId)
            if (result && !result.ok) {
              const message = result.error ?? 'Could not create a resume.'
              setLocalError(message)
              onFailure?.(message)
            }
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <Plus />}
        {label}
      </Button>

      {!onFailure && localError && (
        <p role="alert" className="mt-2 text-sm text-danger-500">
          {localError}
        </p>
      )}
    </>
  )
}
