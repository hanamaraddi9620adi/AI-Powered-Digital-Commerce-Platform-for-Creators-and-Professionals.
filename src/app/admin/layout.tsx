import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/site/logo'
import { UserMenu } from '@/components/site/user-menu'
import { Badge } from '@/components/ui/badge'
import { requireAdmin } from '@/lib/auth/session'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Redirects non-admins before any admin markup is produced.
  const user = await requireAdmin()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5">
          <Logo href="/admin" />
          <Badge variant="danger">Admin</Badge>

          <Link
            href="/dashboard"
            className="ml-auto inline-flex items-center gap-1.5 text-sm text-ink-500 transition-colors hover:text-ink-900"
          >
            <ArrowLeft className="size-4" />
            Back to dashboard
          </Link>

          <UserMenu name={user.name} email={user.email} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8">{children}</main>
    </div>
  )
}
