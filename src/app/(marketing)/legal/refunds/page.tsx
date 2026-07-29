import type { Metadata } from 'next'
import { BRAND } from '@/lib/brand'

export const metadata: Metadata = { title: 'Refund policy' }

export default function RefundsPage() {
  return (
    <>
      <h1>Refund and cancellation policy</h1>
      <p className="text-sm text-ink-500">
        Last updated {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
      </p>

      <h2>Subscriptions</h2>
      <ul>
        <li>
          You can cancel at any time from your billing settings. Access
          continues until the end of the period you have already paid for.
        </li>
        <li>
          We do not automatically refund partial periods. If you were charged
          for a renewal you did not intend and have not used the service since,
          contact us within <strong>7 days</strong> of the charge and we will
          refund it.
        </li>
        <li>
          If a technical fault on our side prevented you from using a paid
          feature for a sustained period, we will refund that period on request.
        </li>
      </ul>

      <h2>Digital product purchases</h2>
      <p>
        Downloadable products are delivered instantly and cannot be returned
        once accessed, so we do not offer change-of-mind refunds. We will refund
        in full when:
      </p>
      <ul>
        <li>the file is corrupt, incomplete or will not open;</li>
        <li>
          the product is materially different from what the listing described;
        </li>
        <li>you were charged more than once for the same item;</li>
        <li>
          you bought something already included in your plan and had not yet
          downloaded it.
        </li>
      </ul>

      <h2>How to request a refund</h2>
      <p>
        Email <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>{' '}
        with your order number and what went wrong. We respond within two
        business days. Approved refunds are returned via Razorpay to the
        original payment method and typically take 5–7 business days to appear,
        depending on your bank.
      </p>

      <h2>Chargebacks</h2>
      <p>
        Please contact us before raising a chargeback — we can almost always
        resolve it faster directly. Accounts with an unresolved chargeback are
        suspended until the dispute is settled.
      </p>

      <p className="mt-10 rounded-lg bg-warning-50 p-4 text-sm text-warning-500 ring-1 ring-warning-500/20">
        Operator note: Razorpay checks that this page exists and is reachable
        during account activation. Adjust the windows above to match what you
        can actually honour, then remove this notice.
      </p>
    </>
  )
}
