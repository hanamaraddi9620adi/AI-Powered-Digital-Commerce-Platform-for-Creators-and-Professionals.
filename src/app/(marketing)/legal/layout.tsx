import Link from 'next/link'

const PAGES = [
  { href: '/legal/terms', label: 'Terms of service' },
  { href: '/legal/privacy', label: 'Privacy policy' },
  { href: '/legal/refunds', label: 'Refund policy' },
]

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-16">
      <div className="grid gap-12 lg:grid-cols-[200px_1fr]">
        <nav className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-sm font-semibold text-ink-900">Legal</p>
          <ul className="mt-3 space-y-1">
            {PAGES.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className="block rounded-lg px-2.5 py-1.5 text-sm text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
                >
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <article
          className="prose-legal max-w-none
            [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-ink-900
            [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink-900
            [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-ink-700
            [&_ul]:mt-3 [&_ul]:space-y-2 [&_ul]:pl-5 [&_li]:list-disc [&_li]:text-ink-700
            [&_a]:font-medium [&_a]:text-brand-700 [&_a]:underline [&_a]:underline-offset-4"
        >
          {children}
        </article>
      </div>
    </div>
  )
}
