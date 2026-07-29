# CareerForge

A production-grade SaaS platform: an ATS-ready resume builder, an AI cover
letter writer, a portfolio site generator, and a digital product store — with
hybrid billing (subscriptions **and** one-time purchases) through Razorpay, in
both INR and USD.

Built on Next.js 16, React 19, Prisma 7, PostgreSQL and Tailwind v4.

---

## What is built

| Area | Status |
| --- | --- |
| Email/password auth, DB-backed revocable sessions | Working |
| Server-enforced entitlement engine (plans, quotas, credits) | Working |
| Resume builder: 8 templates, autosave, ATS scoring | Working |
| Watermarked server-rendered previews | Working |
| PDF export with a real text layer (ATS-parseable) | Working |
| Digital store, checkout, customer library | Working |
| Single-use signed download links | Working |
| AI cover letters + job-match scoring | Working (needs an API key) |
| Portfolio generator with public pages | Working |
| Razorpay subscriptions, orders, webhooks, refunds | Working (needs keys) |
| Dual currency INR/USD with country detection | Working |
| Admin console | Working |
| Legal pages (required by Razorpay) | Drafted — **needs your review** |

---

## Running it locally

You need Node 20.9+ and a PostgreSQL database.

```bash
npm install
```

Start a database. Either use Docker:

```bash
docker run -d --name careerforge-db -e POSTGRES_PASSWORD=careerforge -e POSTGRES_USER=careerforge -e POSTGRES_DB=careerforge -p 55432:5432 postgres:17-alpine
```

…or point `DATABASE_URL` in `.env` at any Postgres instance.

Then set up the schema and seed the catalogue:

```bash
npm run setup
```

```bash
npm run dev
```

The seed creates an admin account. **Change its password immediately.**

- Email: `admin@careerforge.local`
- Password: `ChangeMe!2026`

---

## What you need to do manually

Everything below requires an account or a decision only you can make. The
platform runs without any of it — features degrade with a clear message rather
than crashing — so you can do these in any order.

### 1. Connect Razorpay (required for any payment)

1. Create an account at [dashboard.razorpay.com](https://dashboard.razorpay.com)
   and complete KYC. Business and bank details are needed before you can accept
   live payments; **test mode works immediately**.

2. Go to **Account & Settings → API Keys** and generate **Test Mode** keys.
   Put them in `.env`:

   ```
   RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
   RAZORPAY_KEY_SECRET="xxxxxxxx"
   NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
   ```

   `NEXT_PUBLIC_RAZORPAY_KEY_ID` is the same value as `RAZORPAY_KEY_ID`. It is
   the publishable key and is safe in the browser. The **secret must never** be
   given a `NEXT_PUBLIC_` prefix.

3. Create the subscription plans inside Razorpay and link them to ours:

   ```bash
   npm run razorpay:sync
   ```

   This creates one Razorpay plan per tier × currency × interval (12 in total)
   and stores the ids. Subscription checkout will not work until this runs. It
   is safe to re-run.

4. Go to **Account & Settings → Webhooks → Add New Webhook**:

   - **URL**: `https://yourdomain.com/api/webhooks/razorpay`
   - **Secret**: invent a strong random string, and put the same value in
     `RAZORPAY_WEBHOOK_SECRET`
   - **Active events**: `subscription.activated`, `subscription.charged`,
     `subscription.pending`, `subscription.halted`, `subscription.cancelled`,
     `subscription.completed`, `order.paid`, `payment.captured`,
     `payment.failed`, `refund.processed`

   The webhook is the authoritative path for granting access. Without it,
   customers who close the tab mid-payment will not receive what they bought.

5. **For USD**: international payments need separate approval. Request it under
   **Account & Settings → Payment Methods → International**. Until it is
   approved, `npm run razorpay:sync` will fail on the USD plans and succeed on
   INR — which is fine, INR customers can buy meanwhile.

6. When you are ready to go live, swap the test keys for live keys and re-run
   `npm run razorpay:sync` (live mode needs its own plans).

### 2. Review the legal pages

Razorpay checks that Terms, Privacy and Refund pages exist and are reachable
before activating a live account. Drafts are at `/legal/terms`,
`/legal/privacy` and `/legal/refunds`.

They contain `[CITY, STATE]` placeholders and an operator note. **Replace your
business name, address and jurisdiction, have a lawyer review them, and delete
the operator notes.** They are a starting point, not legal advice.

### 3. Production database (Neon)

1. Create a project at [neon.tech](https://neon.tech) (the free tier is enough
   to start).
2. Copy the **pooled** connection string — it contains `-pooler`. The pooled
   one matters on serverless; the direct one will exhaust connections.
3. Set it as `DATABASE_URL`, then:

   ```bash
   npm run db:deploy
   ```

### 4. Product file storage (Cloudflare R2)

Store products currently have catalogue entries but no files, so downloads
return a clear "not uploaded yet" message.

1. Create an R2 bucket at [dash.cloudflare.com](https://dash.cloudflare.com).
   **Keep it private** — the platform serves files through signed, single-use
   links, so public access would defeat the protection entirely.
2. Create an API token with Object Read & Write.
3. Fill in `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.
4. Upload each product file, then set the `fileKey` and `fileName` columns on
   the matching `Product` row (via `npm run db:studio`).

R2 is recommended over S3 because it has no egress fees, which matters when you
are serving large downloads.

Without R2 configured, files are read from a local `.storage/` folder — useful
in development, not suitable for serverless production.

### 5. AI features

Get a key from [console.anthropic.com](https://console.anthropic.com) and set
`ANTHROPIC_API_KEY`. Cover letters cost 5 credits each; credits are granted
monthly per plan and refunded automatically if generation fails.

### 6. Deploy to Vercel

```bash
npx vercel
```

Add every variable from `.env.example` in **Project Settings → Environment
Variables**. Set `APP_URL` and `NEXT_PUBLIC_APP_URL` to your real domain.

Generate a fresh `AUTH_SECRET` for production — do not reuse the local one:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

`vercel.json` already schedules the daily maintenance job. Set `CRON_SECRET` so
that endpoint is protected.

---

## How the anti-piracy design works

The requirement was that people should not be able to use the tools for free
and screenshot the output. That is enforced structurally, not cosmetically:

- **The editor is never sent to unpaid users.** `/dashboard/resumes` returns a
  paywall *page* — the editor markup, inputs and template picker are absent
  from the HTML entirely. There is nothing to reveal in devtools.
- **Public previews render sample data only.** The gallery renders a fixed
  fictional resume, never anything a visitor typed, so there is nothing of
  theirs to capture.
- **Watermarks are burned into pixels.** Previews are rasterised server-side by
  sharp and the watermark is composited into the same buffer. There is no
  overlay element to delete and no clean copy in the response.
- **Locked previews are capped below print resolution** (~64 DPI at A4).
- **AI responses are gated before the model call**, so no partial output exists
  to stitch together.
- **Downloads use single-use, short-lived tokens** against private storage,
  checked against the session they were issued to, with every download logged.

The one thing this deliberately does *not* do is try to stop someone
screenshotting a preview of the sample resume. That is unpreventable on the
web, and it costs you nothing — it is marketing.

---

## Architecture notes

- **Money is stored as integers in the smallest unit** (paise, cents) because
  Razorpay transacts that way and floats cannot represent currency exactly.
- **Prices are never accepted from the client.** Checkout takes product slugs;
  amounts are always read from the database.
- **Sessions are opaque random tokens stored as HMACs**, not JWTs. That costs
  one indexed lookup per request and buys instant revocation — which matters
  when a subscription lapses or a password changes.
- **Concurrency-sensitive operations use single-statement guards.** Credit
  spending, export quotas and rate limits all put their check in the `WHERE`
  clause so parallel requests cannot both pass.
- **Webhooks are idempotent.** Events are recorded before processing and marked
  processed after, so a retry after a failure is reprocessed rather than
  silently dropped as a duplicate.
- **Two resume renderers, deliberately.** SVG→PNG for previews (extraction
  resistant) and a real vector PDF for export (ATS-parseable). An image-based
  PDF would look identical and fail every automated screen.

---

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript, no emit |
| `npm run setup` | Migrate, generate and seed in one go |
| `npm run db:migrate` | Create and apply a migration |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:studio` | Browse and edit data |
| `npm run db:seed` | Re-seed plans and products |
| `npm run razorpay:sync` | Create Razorpay plans and store their ids |

---

## Changing the branding

Everything name-facing lives in `src/lib/brand.ts`. Change it there and it
updates across the site, metadata and emails.

Pricing lives in `prisma/seed.ts` — edit the numbers, run `npm run db:seed`,
then re-run `npm run razorpay:sync` to create plans at the new prices.
