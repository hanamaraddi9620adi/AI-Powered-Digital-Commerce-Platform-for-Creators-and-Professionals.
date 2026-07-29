import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { signupAction } from '@/lib/auth/actions'
import { getCurrentUser } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Create your account' }

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; plan?: string }>
}) {
  if (await getCurrentUser()) redirect('/dashboard')

  const { next, plan } = await searchParams

  // Arriving from a pricing card should return to that plan's checkout once
  // the account exists.
  const destination = next ?? (plan ? `/pricing?plan=${plan}` : undefined)

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
        Create your account
      </h1>
      <p className="mt-2 text-ink-500">
        Free to sign up. Choose a plan when you are ready to build.
      </p>

      <div className="mt-8">
        <AuthForm mode="signup" action={signupAction} next={destination} />
      </div>

      <p className="mt-6 text-center text-sm text-ink-500">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-medium text-brand-700 underline underline-offset-4"
        >
          Log in
        </Link>
      </p>

      <p className="mt-6 text-center text-xs leading-relaxed text-ink-400">
        By creating an account you agree to our{' '}
        <Link href="/legal/terms" className="underline underline-offset-2">
          terms
        </Link>{' '}
        and{' '}
        <Link href="/legal/privacy" className="underline underline-offset-2">
          privacy policy
        </Link>
        .
      </p>
    </>
  )
}
