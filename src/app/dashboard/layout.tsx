import Link from 'next/link'
import { Logo } from '@/components/site/logo'
import { UserMenu } from '@/components/site/user-menu'
import { DashboardNav } from '@/components/dashboard/dashboard-nav'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { requireUser } from '@/lib/auth/session'
import { getAccess } from '@/lib/entitlements'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser('/dashboard')
  const access = await getAccess()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5">
          <Logo href="/dashboard" />

          <div className="ml-auto flex items-center gap-3">
            {access.plan ? (
              <Badge variant="brand" size="md">
                {access.plan.name}
              </Badge>
            ) : (
              <Button asChild size="sm">
                <Link href="/pricing">Choose a plan</Link>
              </Button>
            )}
            <UserMenu name={user.name} email={user.email} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-8 px-5 py-8">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24">
            <DashboardNav isAdmin={user.role === 'ADMIN'} />
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
