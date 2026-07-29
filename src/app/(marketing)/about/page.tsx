import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { BRAND } from '@/lib/brand'

export const metadata: Metadata = {
  title: 'About',
  description: `Why ${BRAND.name} exists and how it works.`,
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-4xl font-semibold tracking-tight text-balance text-ink-900">
        Built because job hunting wastes too much time on the wrong things
      </h1>

      <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink-700">
        <p>
          Most people lose their first week of a job search to formatting. They
          fight a Word template, guess whether an applicant tracking system can
          read it, rewrite the same cover letter twelve times, and never get
          round to the part that actually matters — making a clear case for
          themselves.
        </p>
        <p>
          {BRAND.name} exists to remove that overhead. The resume builder
          produces documents that parse correctly. The AI writer reads the
          actual job description instead of producing generic filler. The
          portfolio generator gets a personal site online without a hosting
          bill. And the store carries the reference material people usually
          spend months assembling.
        </p>

        <h2 className="pt-6 text-2xl font-semibold tracking-tight text-ink-900">
          How we think about pricing
        </h2>
        <p>
          Plans are priced separately for India and for international
          customers — not converted at an exchange rate. A price that is fair in
          Bengaluru is not the same number that is fair in Berlin, and
          pretending otherwise just prices one of them out.
        </p>

        <h2 className="pt-6 text-2xl font-semibold tracking-tight text-ink-900">
          Why the tools sit behind a plan
        </h2>
        <p>
          You can see every template in full before paying, rendered at real
          size with realistic content. What you cannot do is run your own data
          through the builder for free and screenshot the result. That is a
          deliberate choice. Tools that are free to use and trivial to extract
          from stop getting maintained, and the people who lose out are the ones
          who paid.
        </p>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/pricing">See plans</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/contact">Get in touch</Link>
        </Button>
      </div>
    </div>
  )
}
