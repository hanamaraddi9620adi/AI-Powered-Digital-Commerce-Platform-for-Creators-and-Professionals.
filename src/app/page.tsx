import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  Check,
  FileText,
  Globe,
  Lock,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react'
import { SiteHeader } from '@/components/site/site-header'
import { SiteFooter } from '@/components/site/site-footer'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { db } from '@/lib/db'
import { getRequestCurrency } from '@/lib/currency'
import { formatMoney, planPrice, productCompareAt, productPrice } from '@/lib/money'
import { RESUME_TEMPLATES } from '@/lib/resume/templates'
import { BRAND } from '@/lib/brand'

const TOOLS = [
  {
    icon: FileText,
    name: 'Resume builder',
    copy: 'Eight templates that survive real applicant tracking systems. Live ATS scoring tells you what is missing before a recruiter does.',
  },
  {
    icon: Sparkles,
    name: 'AI cover letters',
    copy: 'Paste a job description. Get a letter written against that specific posting, plus a match score showing exactly which requirements you miss.',
  },
  {
    icon: Globe,
    name: 'Portfolio sites',
    copy: 'Fill in a form, publish a personal site on your own subdomain. Custom domains on Elite. No hosting bill, no maintenance.',
  },
  {
    icon: ShoppingBag,
    name: 'Career store',
    copy: 'Interview vaults, DSA pattern guides, Notion systems and contract packs. Buy individually, or get the library included with Elite.',
  },
]

const FAQS = [
  {
    q: 'Can I try the resume builder before paying?',
    a: 'You can see every template rendered in full, at real size, with realistic content — that is the gallery below. The editor itself opens once you are on a plan. We are upfront about this: it keeps the tools worth paying for, and it means the people building alongside you are serious about their search.',
    lockIcon: true,
  },
  {
    q: 'Do the resumes actually pass ATS screening?',
    a: 'Every template exports as a real text-layer PDF, not an image, so parsers can read it. The builder scores your document against the job description and flags missing keywords, weak verbs and formatting that commonly breaks parsing.',
  },
  {
    q: 'What currencies can I pay in?',
    a: 'Indian rupees or US dollars, switchable at the top of any page. Payments run through Razorpay, which supports UPI, net banking, all major cards and international payments.',
  },
  {
    q: 'Can I cancel whenever I want?',
    a: 'Yes, from your billing settings, in one click. You keep access until the end of the period you have already paid for, and anything you bought outright from the store stays yours permanently.',
  },
  {
    q: 'What happens to my work if I cancel?',
    a: 'Your resumes and cover letters stay in your account. You can read them and re-subscribe to pick up where you left off; exporting and editing pause while the subscription is inactive.',
  },
]

export default async function LandingPage() {
  const currency = await getRequestCurrency()

  const [plans, products] = await Promise.all([
    db.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    db.product.findMany({
      where: { isActive: true, isFeatured: true },
      orderBy: { sortOrder: 'asc' },
      take: 3,
    }),
  ])

  const entryPlan = plans[0]
  const galleryTemplates = RESUME_TEMPLATES.slice(0, 4)

  return (
    <>
      <div className="surface-dark">
        <SiteHeader onDark />

        <section className="relative overflow-hidden">
          <div aria-hidden className="absolute inset-0 grid-lines" />
          <div aria-hidden className="absolute inset-x-0 top-0 h-[560px] glow-brand" />

          <div className="relative mx-auto max-w-6xl px-5 pt-20 pb-24 sm:pt-28">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="onDark" size="md" className="mb-6">
                <Star className="size-3.5" />
                Built for students, freshers and working professionals
              </Badge>

              <h1 className="text-4xl font-semibold tracking-tight text-balance text-white sm:text-6xl">
                Everything you need to{' '}
                <span className="text-gradient">get hired</span>, in one place.
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-ink-300">
                An ATS-ready resume builder, an AI cover letter writer that reads
                the actual job description, a portfolio site, and a store full of
                career material that took people years to compile.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" variant="onDark">
                  <Link href="/signup">
                    Start building
                    <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outlineOnDark">
                  <Link href="/templates">See the templates</Link>
                </Button>
              </div>

              {entryPlan && (
                <p className="mt-5 text-sm text-ink-400">
                  Plans from{' '}
                  <span className="font-medium text-white">
                    {formatMoney(planPrice(entryPlan, currency, 'MONTHLY'), currency)}
                  </span>{' '}
                  a month · Cancel anytime
                </p>
              )}
            </div>

            {/* The hero preview is the same watermarked, server-rendered image
                the public gallery uses. There is no privileged render path. */}
            <div className="relative mx-auto mt-16 max-w-4xl">
              <div
                aria-hidden
                className="absolute -inset-x-8 -top-8 bottom-0 rounded-[2rem] bg-gradient-to-b from-white/10 to-transparent blur-2xl"
              />
              <div className="relative grid gap-5 sm:grid-cols-2">
                {galleryTemplates.slice(0, 2).map((template, index) => (
                  <div
                    key={template.id}
                    className={
                      index === 1
                        ? 'hidden overflow-hidden rounded-xl ring-1 ring-white/15 sm:block'
                        : 'overflow-hidden rounded-xl ring-1 ring-white/15'
                    }
                  >
                    <Image
                      src={`/api/preview/resume?template=${template.id}&w=640`}
                      alt={`${template.name} resume template preview`}
                      width={640}
                      height={905}
                      unoptimized
                      priority={index === 0}
                      className="locked-asset w-full"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <main>
        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
              Four tools that do the unglamorous work
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-600">
              Most job hunts stall on formatting, tailoring, and chasing down
              material. These handle all three.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {TOOLS.map((tool) => (
              <div
                key={tool.name}
                className="rounded-card border border-ink-200 bg-white p-7 shadow-subtle transition-shadow hover:shadow-raised"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                  <tool.icon className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink-900">
                  {tool.name}
                </h3>
                <p className="mt-2 leading-relaxed text-ink-600">{tool.copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-ink-200 bg-white py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
                  See every template in full, before you pay
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-600">
                  Rendered at real size with real content, so you know exactly
                  what you are getting. The editor unlocks with any plan.
                </p>
              </div>
              <Button asChild variant="secondary">
                <Link href="/templates">
                  All {RESUME_TEMPLATES.length} templates
                  <ArrowRight />
                </Link>
              </Button>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {galleryTemplates.map((template) => (
                <Link
                  key={template.id}
                  href="/templates"
                  className="group rounded-card border border-ink-200 bg-ink-50 p-3 transition-all hover:-translate-y-0.5 hover:shadow-raised"
                >
                  <div className="preview-canvas overflow-hidden rounded-lg ring-1 ring-ink-200">
                    <Image
                      src={`/api/preview/resume?template=${template.id}&w=480`}
                      alt={`${template.name} template`}
                      width={480}
                      height={679}
                      unoptimized
                      className="locked-asset w-full"
                    />
                  </div>
                  <div className="flex items-center justify-between px-1 pt-3">
                    <span className="text-sm font-medium text-ink-900">
                      {template.name}
                    </span>
                    {template.badge && (
                      <Badge variant="brand">{template.badge}</Badge>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {products.length > 0 && (
          <section className="mx-auto max-w-6xl px-5 py-24">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
                  The material, not just the tools
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-600">
                  Buy what you need outright, or get the entire library included
                  with an Elite plan.
                </p>
              </div>
              <Button asChild variant="secondary">
                <Link href="/store">
                  Browse the store
                  <ArrowRight />
                </Link>
              </Button>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {products.map((product) => {
                const price = productPrice(product, currency)
                const compareAt = productCompareAt(product, currency)

                return (
                  <Link
                    key={product.id}
                    href={`/store/${product.slug}`}
                    className="group flex flex-col rounded-card border border-ink-200 bg-white p-6 shadow-subtle transition-all hover:-translate-y-0.5 hover:shadow-raised"
                  >
                    <Badge variant="neutral" className="self-start capitalize">
                      {product.category.replace(/_/g, ' ').toLowerCase()}
                    </Badge>
                    <h3 className="mt-4 font-semibold text-ink-900 group-hover:text-brand-700">
                      {product.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-600">
                      {product.subtitle}
                    </p>
                    <div className="mt-5 flex items-baseline gap-2">
                      <span className="text-xl font-semibold text-ink-900">
                        {formatMoney(price, currency)}
                      </span>
                      {compareAt && compareAt > price && (
                        <span className="text-sm text-ink-400 line-through">
                          {formatMoney(compareAt, currency)}
                        </span>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        <section className="border-t border-ink-200 bg-white py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
                Simple plans, two currencies
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-ink-600">
                Priced separately for India and the rest of the world, not
                converted.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {plans.map((plan) => {
                const highlights = (plan.highlights as string[]) ?? []
                return (
                  <div
                    key={plan.id}
                    className={
                      plan.isFeatured
                        ? 'relative rounded-card border-2 border-brand-600 bg-white p-7 shadow-float'
                        : 'rounded-card border border-ink-200 bg-white p-7 shadow-subtle'
                    }
                  >
                    {plan.isFeatured && (
                      <span className="absolute -top-3 left-7 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-medium text-white">
                        Most popular
                      </span>
                    )}
                    <h3 className="text-lg font-semibold text-ink-900">
                      {plan.name}
                    </h3>
                    <p className="mt-1 text-sm text-ink-500">{plan.tagline}</p>
                    <p className="mt-5">
                      <span className="text-4xl font-semibold tracking-tight text-ink-900">
                        {formatMoney(planPrice(plan, currency, 'MONTHLY'), currency)}
                      </span>
                      <span className="text-ink-500"> /month</span>
                    </p>
                    <Button
                      asChild
                      className="mt-6 w-full"
                      variant={plan.isFeatured ? 'primary' : 'secondary'}
                    >
                      <Link href={`/signup?plan=${plan.slug}`}>
                        Choose {plan.name}
                      </Link>
                    </Button>
                    <ul className="mt-7 space-y-3">
                      {highlights.map((item) => (
                        <li key={item} className="flex gap-2.5 text-sm text-ink-700">
                          <Check className="mt-0.5 size-4 shrink-0 text-brand-600" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>

            <p className="mt-8 text-center text-sm text-ink-500">
              Want annual pricing and the full comparison?{' '}
              <Link
                href="/pricing"
                className="font-medium text-brand-700 underline underline-offset-4"
              >
                See the full pricing page
              </Link>
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-24">
          <h2 className="text-3xl font-semibold tracking-tight text-ink-900">
            Questions people actually ask
          </h2>
          <dl className="mt-10 divide-y divide-ink-200">
            {FAQS.map((faq) => (
              <div key={faq.q} className="py-6">
                <dt className="flex gap-3 font-medium text-ink-900">
                  {faq.lockIcon && (
                    <Lock className="mt-0.5 size-4 shrink-0 text-brand-600" />
                  )}
                  {faq.q}
                </dt>
                <dd className="mt-2.5 leading-relaxed text-ink-600">{faq.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="surface-dark relative overflow-hidden">
          <div aria-hidden className="absolute inset-0 grid-lines" />
          <div className="relative mx-auto max-w-3xl px-5 py-24 text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Your next application deserves better than a Word template
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-300">
              {BRAND.description}
            </p>
            <Button asChild size="lg" variant="onDark" className="mt-9">
              <Link href="/signup">
                Create your account
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  )
}
