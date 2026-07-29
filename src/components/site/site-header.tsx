import Link from 'next/link'
import { Logo } from '@/components/site/logo'
import { UserMenu } from '@/components/site/user-menu'
import { CurrencySwitcher } from '@/components/site/currency-switcher'
import { Button } from '@/components/ui/button'
import { NAV_LINKS } from '@/lib/brand'
import { getCurrentUser } from '@/lib/auth/session'
import { getRequestCurrency } from '@/lib/currency'
import { cn } from '@/lib/utils'

export async function SiteHeader({ onDark = false }: { onDark?: boolean }) {
  const [user, currency] = await Promise.all([
    getCurrentUser(),
    getRequestCurrency(),
  ])

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b backdrop-blur',
        onDark
          ? 'border-white/10 bg-ink-950/80'
          : 'border-ink-200 bg-white/85',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Logo onDark={onDark} />

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                onDark
                  ? 'text-white/70 hover:bg-white/10 hover:text-white'
                  : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <CurrencySwitcher
            current={currency}
            onDark={onDark}
            className="hidden sm:inline-flex"
          />

          {user ? (
            <UserMenu name={user.name} email={user.email} onDark={onDark} />
          ) : (
            <>
              <Button
                asChild
                variant={onDark ? 'outlineOnDark' : 'ghost'}
                size="sm"
                className="hidden sm:inline-flex"
              >
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild variant={onDark ? 'onDark' : 'primary'} size="sm">
                <Link href="/signup">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
