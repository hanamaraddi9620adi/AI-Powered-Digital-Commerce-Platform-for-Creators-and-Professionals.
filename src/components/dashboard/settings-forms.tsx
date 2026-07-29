'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import {
  changePassword,
  updateProfile,
  type SettingsState,
} from '@/app/dashboard/settings/actions'

function Save({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending && <Loader2 className="animate-spin" />}
      {label}
    </Button>
  )
}

function Feedback({ state }: { state: SettingsState }) {
  if (!state) return null

  if (state.ok) {
    return (
      <p className="flex items-center gap-2 text-sm text-success-500">
        <Check className="size-4" />
        {state.message}
      </p>
    )
  }

  return (
    <p role="alert" className="flex items-center gap-2 text-sm text-danger-500">
      <AlertCircle className="size-4" />
      {state.error}
    </p>
  )
}

export function SettingsForms({
  defaultName,
  email,
}: {
  defaultName: string
  email: string
}) {
  const [profileState, profileAction] = useActionState<SettingsState, FormData>(
    updateProfile,
    null,
  )
  const [passwordState, passwordAction] = useActionState<SettingsState, FormData>(
    changePassword,
    null,
  )

  return (
    <>
      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <h2 className="font-semibold text-ink-900">Profile</h2>
        <form action={profileAction} className="mt-4 space-y-4">
          <Field label="Display name" htmlFor="name">
            <Input id="name" name="name" defaultValue={defaultName} required />
          </Field>

          <Field label="Email" htmlFor="email" hint="Contact support to change your email.">
            <Input id="email" value={email} disabled readOnly />
          </Field>

          <div className="flex items-center gap-4">
            <Save label="Save profile" />
            <Feedback state={profileState} />
          </div>
        </form>
      </section>

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <h2 className="font-semibold text-ink-900">Password</h2>
        <p className="mt-1 text-sm text-ink-500">
          Changing your password signs out every other device.
        </p>

        <form action={passwordAction} className="mt-4 space-y-4">
          <Field label="Current password" htmlFor="current">
            <Input
              id="current"
              name="current"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>

          <Field label="New password" htmlFor="next" hint="At least 8 characters.">
            <Input
              id="next"
              name="next"
              type="password"
              autoComplete="new-password"
              required
            />
          </Field>

          <Field label="Confirm new password" htmlFor="confirm">
            <Input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
            />
          </Field>

          <div className="flex items-center gap-4">
            <Save label="Change password" />
            <Feedback state={passwordState} />
          </div>
        </form>
      </section>
    </>
  )
}
