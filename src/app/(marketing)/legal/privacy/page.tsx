import type { Metadata } from 'next'
import { BRAND } from '@/lib/brand'

export const metadata: Metadata = { title: 'Privacy policy' }

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy policy</h1>
      <p className="text-sm text-ink-500">
        Last updated {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account data</strong> — your name, email address and a hashed
          password. We never store your password in a readable form.
        </li>
        <li>
          <strong>Content you create</strong> — resumes, cover letters and
          portfolio details you enter.
        </li>
        <li>
          <strong>Purchase records</strong> — what you bought, when, and the
          amount. Card and bank details are handled entirely by Razorpay and
          never reach our servers.
        </li>
        <li>
          <strong>Technical data</strong> — IP address, browser user agent and
          approximate country. We use these for security, rate limiting and to
          decide which currency to show you.
        </li>
      </ul>

      <h2>What we do with it</h2>
      <p>
        We use your data to operate the service: authenticate you, render your
        documents, process payments, enforce plan limits and provide support. We
        do not sell personal data, and we do not share it for advertising.
      </p>

      <h2>AI processing</h2>
      <p>
        When you use the cover letter or job-matching tools, the text you submit
        is sent to our AI provider to generate a response. It is processed to
        produce your output and is not used to train their models. Do not paste
        information into these tools that you would not want processed by a
        third-party provider.
      </p>

      <h2>Payments</h2>
      <p>
        Payments are processed by Razorpay. When you check out, Razorpay
        receives the details necessary to take payment and is the controller of
        that data under its own privacy policy. We receive only a payment
        identifier and status.
      </p>

      <h2>Cookies</h2>
      <p>
        We use a small number of strictly necessary cookies: one to keep you
        logged in, and one to remember your currency preference. We do not use
        advertising or cross-site tracking cookies.
      </p>

      <h2>Retention</h2>
      <p>
        We keep account and content data for as long as your account exists.
        Transaction records are retained as long as required for tax and
        accounting obligations. Deleting your account removes your content;
        anonymised financial records may be retained where the law requires.
      </p>

      <h2>Your rights</h2>
      <p>
        You can request a copy of your data, ask us to correct it, or ask us to
        delete your account. Write to{' '}
        <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a> and we
        will respond within 30 days.
      </p>

      <h2>Security</h2>
      <p>
        Passwords are hashed with bcrypt. Session tokens are stored only as
        keyed hashes, so a database leak alone cannot be replayed into a login.
        Paid files are served through short-lived, single-use signed links
        rather than public URLs.
      </p>

      <h2>Contact</h2>
      <p>
        Privacy questions:{' '}
        <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.
      </p>

      <p className="mt-10 rounded-lg bg-warning-50 p-4 text-sm text-warning-500 ring-1 ring-warning-500/20">
        Operator note: add your registered business name and address, and
        confirm the retention periods match your accountant&rsquo;s advice
        before going live. Remove this notice afterwards.
      </p>
    </>
  )
}
