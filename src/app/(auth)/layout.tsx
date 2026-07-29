import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'
import { Logo } from '@/components/site/logo'

const PROOF = [
  'Eight ATS-tested resume templates',
  'AI cover letters written against the real job description',
  'Portfolio site on your own subdomain',
  'Career library included on Elite',
]

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="flex flex-1 flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition-colors hover:text-ink-900"
          >
            <ArrowLeft className="size-4" />
            Back to site
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>

      {/* Reassurance panel, hidden on small screens where it would just push
          the form below the fold. */}
      <aside className="surface-dark relative hidden overflow-hidden lg:flex lg:w-[42%] lg:flex-col lg:justify-center lg:px-14">
        <div aria-hidden className="absolute inset-0 grid-lines" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-96 glow-brand" />

        <div className="relative">
          <h2 className="text-3xl font-semibold tracking-tight text-balance text-white">
            Your next application deserves better than a Word template.
          </h2>
          <ul className="mt-9 space-y-4">
            {PROOF.map((item) => (
              <li key={item} className="flex gap-3 text-ink-300">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-500/20 text-brand-300">
                  <Check className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}
