import Link from 'next/link'
import { Logo } from '@/components/site/logo'
import { BRAND } from '@/lib/brand'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/templates', label: 'Resume templates' },
      { href: '/store', label: 'Digital store' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/dashboard', label: 'Dashboard' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/legal/terms', label: 'Terms of service' },
      { href: '/legal/privacy', label: 'Privacy policy' },
      { href: '/legal/refunds', label: 'Refund policy' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-ink-200 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500">
              {BRAND.description}
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h4 className="text-sm font-semibold text-ink-900">{column.title}</h4>
              <ul className="mt-3 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-500 transition-colors hover:text-ink-900"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-ink-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-400">
            © {new Date().getFullYear()} {BRAND.legalName}. All rights reserved.
          </p>
          <p className="text-sm text-ink-400">
            Payments secured by Razorpay · Prices in INR and USD
          </p>
        </div>
      </div>
    </footer>
  )
}
