'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CreditCard,
  FileText,
  Globe,
  LayoutDashboard,
  Library,
  Settings,
  Shield,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  /** Match the path exactly, so /dashboard does not stay lit on child routes. */
  exact?: boolean
}

const SECTIONS: { title: string | null; items: NavItem[] }[] = [
  {
    title: null,
    items: [{ href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true }],
  },
  {
    title: 'Build',
    items: [
      { href: '/dashboard/resumes', label: 'Resumes', icon: FileText },
      { href: '/dashboard/cover-letters', label: 'Cover letters', icon: Sparkles },
      { href: '/dashboard/portfolio', label: 'Portfolio', icon: Globe },
    ],
  },
  {
    title: 'Account',
    items: [
      { href: '/dashboard/library', label: 'My library', icon: Library },
      { href: '/dashboard/billing', label: 'Billing', icon: CreditCard },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export function DashboardNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname()

  function isActive(href: string, exact?: boolean) {
    return exact ? pathname === href : pathname.startsWith(href)
  }

  return (
    <nav className="space-y-6">
      {SECTIONS.map((section, index) => (
        <div key={section.title ?? index}>
          {section.title && (
            <p className="px-3 pb-2 text-xs font-semibold tracking-wide text-ink-400 uppercase">
              {section.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href, item.exact) ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive(item.href, item.exact)
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {isAdmin && (
        <div>
          <p className="px-3 pb-2 text-xs font-semibold tracking-wide text-ink-400 uppercase">
            Admin
          </p>
          <Link
            href="/admin"
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              pathname.startsWith('/admin')
                ? 'bg-brand-50 text-brand-700'
                : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
            )}
          >
            <Shield className="size-4" />
            Admin console
          </Link>
        </div>
      )}
    </nav>
  )
}
