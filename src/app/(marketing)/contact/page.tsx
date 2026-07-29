import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail, MessageSquare, Receipt } from 'lucide-react'
import { BRAND } from '@/lib/brand'

export const metadata: Metadata = {
  title: 'Contact',
  description: `Get in touch with the ${BRAND.name} team.`,
}

const ROUTES = [
  {
    icon: Receipt,
    title: 'Billing and refunds',
    body: 'Include your order number and we will sort it out. Most billing issues are resolved the same day.',
    action: `mailto:${BRAND.supportEmail}?subject=Billing%20question`,
    label: 'Email about billing',
  },
  {
    icon: MessageSquare,
    title: 'Product help',
    body: 'Stuck in the builder, or something not rendering the way you expect? Tell us what you were doing and what happened.',
    action: `mailto:${BRAND.supportEmail}?subject=Product%20help`,
    label: 'Email support',
  },
]

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-4xl font-semibold tracking-tight text-ink-900">
        Get in touch
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-600">
        Email reaches a real person. We reply within two business days, usually
        much sooner.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        {ROUTES.map((route) => (
          <div
            key={route.title}
            className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <route.icon className="size-5" />
            </span>
            <h2 className="mt-4 font-semibold text-ink-900">{route.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              {route.body}
            </p>
            <a
              href={route.action}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline underline-offset-4"
            >
              <Mail className="size-4" />
              {route.label}
            </a>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-card border border-ink-200 bg-white p-6">
        <h2 className="font-semibold text-ink-900">Before you write in</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-600">
          Our{' '}
          <Link
            href="/pricing"
            className="font-medium text-brand-700 underline underline-offset-4"
          >
            pricing page
          </Link>{' '}
          answers most billing questions, and the{' '}
          <Link
            href="/legal/refunds"
            className="font-medium text-brand-700 underline underline-offset-4"
          >
            refund policy
          </Link>{' '}
          sets out exactly what we refund and how quickly.
        </p>
      </div>
    </div>
  )
}
