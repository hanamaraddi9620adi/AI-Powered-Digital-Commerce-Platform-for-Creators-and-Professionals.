import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { loginAction } from '@/lib/auth/actions'
import { getCurrentUser } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Log in' }

export default async function LoginPage({
  searchParams,
}: {
  // Next.js 16 delivers searchParams as a promise.
  searchParams: Promise<{ next?: string }>
}) {
  if (await getCurrentUser()) redirect('/dashboard')

  const { next } = await searchParams

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
        Welcome back
      </h1>
      <p className="mt-2 text-ink-500">
        Log in to pick up where you left off.
      </p>

      <div className="mt-8">
        <AuthForm mode="login" action={loginAction} next={next} />
      </div>

      <p className="mt-6 text-center text-sm text-ink-500">
        New here?{' '}
        <Link
          href={next ? `/signup?next=${encodeURIComponent(next)}` : '/signup'}
          className="font-medium text-brand-700 underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </>
  )
}
