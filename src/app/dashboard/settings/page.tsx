import type { Metadata } from 'next'
import { SettingsForms } from '@/components/dashboard/settings-forms'
import { CurrencySwitcher } from '@/components/site/currency-switcher'
import { requireUser } from '@/lib/auth/session'
import { getRequestCurrency } from '@/lib/currency'
import { formatDate } from '@/lib/utils'
import { db } from '@/lib/db'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const user = await requireUser('/dashboard/settings')
  const currency = await getRequestCurrency()

  const sessionCount = await db.session.count({
    where: { userId: user.id, expiresAt: { gt: new Date() } },
  })

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">
          Settings
        </h1>
        <p className="mt-1.5 text-ink-500">
          Your account details and preferences.
        </p>
      </div>

      <SettingsForms defaultName={user.name ?? ''} email={user.email} />

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <h2 className="font-semibold text-ink-900">Currency</h2>
        <p className="mt-1 text-sm text-ink-500">
          Which currency prices are shown and charged in.
        </p>
        <div className="mt-4">
          <CurrencySwitcher current={currency} />
        </div>
      </section>

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <h2 className="font-semibold text-ink-900">Account</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-500">Email</dt>
            <dd className="text-ink-900">{user.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-500">Active sessions</dt>
            <dd className="text-ink-900">{sessionCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-500">Email verified</dt>
            <dd className="text-ink-900">
              {user.emailVerified ? formatDate(user.emailVerified) : 'Not verified'}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
