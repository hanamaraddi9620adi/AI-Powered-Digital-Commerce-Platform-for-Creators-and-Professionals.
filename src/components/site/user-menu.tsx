'use client'

import Link from 'next/link'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { LayoutDashboard, LogOut, Settings, CreditCard, Library } from 'lucide-react'
import { logoutAction } from '@/lib/auth/actions'
import { cn, initials } from '@/lib/utils'

const ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/library', label: 'My library', icon: Library },
  { href: '/dashboard/billing', label: 'Billing', icon: CreditCard },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
]

export function UserMenu({
  name,
  email,
  onDark = false,
}: {
  name: string | null
  email: string
  onDark?: boolean
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            'grid size-9 place-items-center rounded-full text-sm font-semibold transition-colors',
            onDark
              ? 'bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25'
              : 'bg-brand-50 text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100',
          )}
          aria-label="Account menu"
        >
          {initials(name, email)}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-60 rounded-xl border border-ink-200 bg-white p-1.5 shadow-float"
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium text-ink-900">
              {name ?? 'Your account'}
            </p>
            <p className="truncate text-xs text-ink-500">{email}</p>
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />

          {ITEMS.map((item) => (
            <DropdownMenu.Item key={item.href} asChild>
              <Link
                href={item.href}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100 data-[highlighted]:text-ink-900"
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            </DropdownMenu.Item>
          ))}

          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />

          <DropdownMenu.Item asChild>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100"
              >
                <LogOut className="size-4" />
                Sign out
              </button>
            </form>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
