'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import type { AuthState } from '@/lib/auth/actions'

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending && <Loader2 className="animate-spin" />}
      {pending ? 'Just a moment…' : label}
    </Button>
  )
}

export function AuthForm({
  mode,
  action,
  next,
}: {
  mode: 'login' | 'signup'
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>
  next?: string
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(action, null)
  const isSignup = mode === 'signup'

  return (
    <form action={formAction} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}

      {state?.error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-lg bg-danger-50 p-3.5 text-sm text-danger-500 ring-1 ring-danger-500/20"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {isSignup && (
        <Field label="Your name" htmlFor="name" error={state?.fields?.name}>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
            placeholder="Ananya Sharma"
            aria-invalid={Boolean(state?.fields?.name)}
          />
        </Field>
      )}

      <Field label="Email" htmlFor="email" error={state?.fields?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          aria-invalid={Boolean(state?.fields?.email)}
        />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        error={state?.fields?.password}
        hint={isSignup ? 'At least 8 characters.' : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          required
          placeholder="••••••••"
          aria-invalid={Boolean(state?.fields?.password)}
        />
      </Field>

      <SubmitButton label={isSignup ? 'Create account' : 'Log in'} />
    </form>
  )
}
