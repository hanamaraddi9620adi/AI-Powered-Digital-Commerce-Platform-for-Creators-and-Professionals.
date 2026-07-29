import type { Metadata } from 'next'
import { BRAND } from '@/lib/brand'

export const metadata: Metadata = { title: 'Terms of service' }

/**
 * Starting-point terms covering how this platform actually works.
 *
 * Razorpay requires published terms, privacy and refund pages before it will
 * activate a live account, so these exist as a working baseline. They are not
 * legal advice — the operator must review them against their jurisdiction and
 * fill in the business details marked below.
 */
export default function TermsPage() {
  return (
    <>
      <h1>Terms of service</h1>
      <p className="text-sm text-ink-500">
        Last updated {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
      </p>

      <h2>1. Who we are</h2>
      <p>
        {BRAND.legalName} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) operates this
        platform, which provides resume building tools, AI-assisted writing
        tools, portfolio hosting and a catalogue of downloadable digital
        products. By creating an account you agree to these terms.
      </p>

      <h2>2. Accounts</h2>
      <p>
        You are responsible for keeping your login credentials secure and for
        activity that happens under your account. Accounts are for a single
        person. Sharing an account, or reselling access to it, is grounds for
        suspension without refund.
      </p>

      <h2>3. Subscriptions and billing</h2>
      <ul>
        <li>
          Subscriptions renew automatically at the end of each billing period
          until cancelled.
        </li>
        <li>
          You may cancel at any time from your billing settings. Cancellation
          takes effect at the end of the period you have already paid for; we do
          not pro-rate partial periods.
        </li>
        <li>
          Prices are listed in Indian rupees and US dollars. The currency you
          are charged in is the one shown at checkout.
        </li>
        <li>
          We may change prices with at least 30 days&rsquo; notice. Existing
          subscriptions continue at their current price until the next renewal
          after that notice period.
        </li>
      </ul>

      <h2>4. Digital products</h2>
      <p>
        Products purchased outright grant you a perpetual, non-exclusive,
        non-transferable licence to use the files for your own personal or
        internal business purposes. You may not redistribute, resell, sublicense
        or publish the files, in original or modified form, as a competing
        product.
      </p>

      <h2>5. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>
          circumvent, or attempt to circumvent, any access control, watermark,
          rate limit or licensing mechanism;
        </li>
        <li>
          scrape, bulk-download or automate access to paid material beyond
          normal personal use;
        </li>
        <li>
          upload content that is unlawful, infringing, or that you do not have
          the right to use;
        </li>
        <li>
          use the AI tools to generate deliberately false claims about your
          qualifications or experience.
        </li>
      </ul>

      <h2>6. AI-generated content</h2>
      <p>
        Our AI features produce drafts, not finished truth. You are responsible
        for reviewing anything generated before you send it to an employer.
        Accuracy of claims about your own history is yours to verify, and we
        make no warranty that generated content will secure any outcome.
      </p>

      <h2>7. Availability</h2>
      <p>
        We aim for continuous availability but do not guarantee uninterrupted
        service. We may modify or discontinue features; where a change
        materially reduces what a paid plan provides, we will give notice and
        offer a pro-rated refund of the unused period.
      </p>

      <h2>8. Your content</h2>
      <p>
        You retain ownership of everything you enter — resume content, portfolio
        text and uploaded material. You grant us only the limited licence needed
        to store, process and display it back to you in order to run the
        service. We do not sell it and we do not use it to train third-party
        models.
      </p>

      <h2>9. Termination</h2>
      <p>
        You may delete your account at any time. We may suspend accounts that
        breach these terms; where the breach is not fraud or abuse, we will give
        you an opportunity to correct it first.
      </p>

      <h2>10. Liability</h2>
      <p>
        To the extent permitted by law, our total liability arising from the
        service is limited to the amount you paid us in the twelve months before
        the claim. We are not liable for indirect or consequential losses,
        including lost employment opportunities.
      </p>

      <h2>11. Governing law</h2>
      <p>
        These terms are governed by the laws of India, and the courts of{' '}
        <strong>[CITY, STATE — insert your registered location]</strong> have
        exclusive jurisdiction.
      </p>

      <h2>12. Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.
      </p>

      <p className="mt-10 rounded-lg bg-warning-50 p-4 text-sm text-warning-500 ring-1 ring-warning-500/20">
        Operator note: replace the bracketed placeholders with your registered
        business name, address and jurisdiction, and have these reviewed by a
        lawyer before you accept live payments. Remove this notice afterwards.
      </p>
    </>
  )
}
