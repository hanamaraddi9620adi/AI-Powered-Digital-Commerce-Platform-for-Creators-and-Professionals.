/**
 * Seeds plans, the product catalogue and a demo admin.
 *
 * Idempotent: every write is an upsert keyed on a natural unique column, so
 * running it against an existing database refreshes content without
 * duplicating anything or disturbing real customer rows.
 *
 * Run with: npm run db:seed
 */
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const db = new PrismaClient({ adapter })

/**
 * Prices are in the currency's smallest unit: paise for INR, cents for USD.
 *
 * The two ladders are set independently rather than by conversion. Indian
 * buyers are far more price-sensitive online, while USD buyers compare against
 * $20-30/mo incumbents — converting ₹499 to $6 would leave money on the table
 * and read as cheap.
 */
const PLANS = [
  {
    slug: 'starter',
    name: 'Starter',
    tagline: 'Everything you need to land the interview.',
    tier: 1,
    priceInrMonthly: 19_900, // ₹199
    priceInrYearly: 191_000, // ₹1,910 — two months free
    priceUsdMonthly: 500, // $5
    priceUsdYearly: 4_800, // $48
    aiCreditsMonthly: 30,
    resumeExportsMonthly: 10,
    maxResumes: 3,
    maxPortfolios: 0,
    allowsPremiumTemplates: false,
    allowsCustomDomain: false,
    removesWatermark: true,
    storeDiscountPercent: 10,
    sortOrder: 1,
    highlights: [
      '3 resumes, 10 PDF exports a month',
      'Core template collection',
      'ATS score and keyword check',
      '30 AI credits a month',
      '10% off everything in the store',
    ],
  },
  {
    slug: 'pro',
    name: 'Pro',
    tagline: 'For an active search across multiple roles.',
    tier: 2,
    priceInrMonthly: 49_900, // ₹499
    priceInrYearly: 479_000, // ₹4,790
    priceUsdMonthly: 1_200, // $12
    priceUsdYearly: 11_500, // $115
    aiCreditsMonthly: 200,
    resumeExportsMonthly: -1,
    maxResumes: 15,
    maxPortfolios: 1,
    allowsPremiumTemplates: true,
    allowsCustomDomain: false,
    removesWatermark: true,
    storeDiscountPercent: 20,
    sortOrder: 2,
    isFeatured: true,
    highlights: [
      '15 resumes, unlimited exports',
      'Every premium template',
      'AI cover letters and JD matching',
      'Hosted portfolio site',
      '200 AI credits a month',
      '20% off everything in the store',
    ],
  },
  {
    slug: 'elite',
    name: 'Elite',
    tagline: 'Senior roles, personal brand and the full library.',
    tier: 3,
    priceInrMonthly: 129_900, // ₹1,299
    priceInrYearly: 1_247_000, // ₹12,470
    priceUsdMonthly: 2_900, // $29
    priceUsdYearly: 27_800, // $278
    aiCreditsMonthly: 750,
    resumeExportsMonthly: -1,
    maxResumes: -1,
    maxPortfolios: 5,
    allowsPremiumTemplates: true,
    allowsCustomDomain: true,
    removesWatermark: true,
    storeDiscountPercent: 35,
    sortOrder: 3,
    highlights: [
      'Unlimited resumes and exports',
      'Executive template collection',
      '5 portfolio sites with custom domains',
      'Entire digital product library included',
      '750 AI credits a month',
      'Priority support',
    ],
  },
]

const PRODUCTS = [
  {
    slug: 'interview-prep-vault-2026',
    title: 'The 2026 Interview Prep Vault',
    subtitle: '480 real questions with structured answers',
    description:
      'Every question we have seen asked at Indian product companies and global remote teams over the last two years, grouped by round and answered in full. Includes system design walkthroughs, behavioural frameworks and a two-week revision plan you can actually finish.',
    category: 'INTERVIEW_KIT' as const,
    priceInr: 79_900,
    priceUsd: 1_900,
    compareAtInr: 149_900,
    compareAtUsd: 3_500,
    includedInTier: 3,
    isFeatured: true,
    sortOrder: 1,
    highlights: [
      '480 questions across 9 interview rounds',
      '32 system design walkthroughs',
      'Behavioural answers in STAR format',
      'Two-week revision planner',
    ],
  },
  {
    slug: 'dsa-patterns-cheatsheet',
    title: 'DSA Patterns Cheatsheet Bundle',
    subtitle: 'The 21 patterns that cover most interview questions',
    description:
      'Stop grinding random problems. This bundle maps the recurring patterns behind coding interviews, with a worked example, the recognition cue and the template solution for each. Printable one-pagers included.',
    category: 'INTERVIEW_KIT' as const,
    priceInr: 39_900,
    priceUsd: 900,
    compareAtInr: 79_900,
    compareAtUsd: 1_900,
    includedInTier: 2,
    isFeatured: true,
    sortOrder: 2,
    highlights: [
      '21 patterns with recognition cues',
      '120 worked solutions',
      'Printable one-page summaries',
    ],
  },
  {
    slug: 'notion-career-os',
    title: 'Notion Career OS',
    subtitle: 'Track every application in one workspace',
    description:
      'A Notion workspace for running a job search like a pipeline: application tracker, contact CRM, interview notes, offer comparison calculator and a weekly review dashboard. Duplicate it once and it is yours.',
    category: 'NOTION_TEMPLATE' as const,
    priceInr: 59_900,
    priceUsd: 1_400,
    includedInTier: 2,
    sortOrder: 3,
    highlights: [
      'Application pipeline with stages',
      'Recruiter and referral CRM',
      'Offer comparison calculator',
    ],
  },
  {
    slug: 'freelancer-contract-pack',
    title: 'Freelancer Contract & Invoice Pack',
    subtitle: '14 documents that protect you and get you paid',
    description:
      'Editable contracts, scope agreements, change orders and GST-ready invoice templates written for Indian freelancers working with domestic and overseas clients. Plain language, no unnecessary legalese.',
    category: 'CONTRACT_PACK' as const,
    priceInr: 89_900,
    priceUsd: 2_100,
    includedInTier: 3,
    sortOrder: 4,
    highlights: [
      '14 editable documents',
      'GST-ready invoice templates',
      'Domestic and international variants',
      'Late payment and kill-fee clauses',
    ],
  },
  {
    slug: 'personal-finance-tracker',
    title: 'Personal Finance Tracker',
    subtitle: 'Excel and Google Sheets, fully automated',
    description:
      'A budgeting and net-worth tracker that updates itself as you enter transactions. Built for salaried professionals: SIP tracking, EMI schedules, tax-saving buckets and a twelve-month cashflow forecast.',
    category: 'SPREADSHEET' as const,
    priceInr: 29_900,
    priceUsd: 700,
    includedInTier: 2,
    sortOrder: 5,
    highlights: [
      'Excel and Google Sheets versions',
      'SIP and EMI tracking',
      'Twelve-month cashflow forecast',
    ],
  },
  {
    slug: 'land-your-first-dev-job',
    title: 'Land Your First Dev Job',
    subtitle: 'A 180-page playbook for students and freshers',
    description:
      'Written for final-year students and recent graduates in India. Covers building a portfolio worth showing, getting referrals without a network, what actually happens in campus versus off-campus hiring, and how to negotiate a first offer.',
    category: 'EBOOK' as const,
    priceInr: 49_900,
    priceUsd: 1_200,
    compareAtInr: 79_900,
    compareAtUsd: 1_900,
    includedInTier: 2,
    sortOrder: 6,
    highlights: [
      '180 pages, no filler',
      'Referral scripts that get replies',
      'First-offer negotiation guide',
    ],
  },
  {
    slug: 'saas-landing-ui-kit',
    title: 'SaaS Landing Page UI Kit',
    subtitle: '60 Figma sections, production ready',
    description:
      'A Figma library of landing page sections built on a real design system: hero variants, pricing tables, feature grids, testimonial layouts and footers. Auto-layout throughout, light and dark, ready to hand to a developer.',
    category: 'UI_KIT' as const,
    priceInr: 129_900,
    priceUsd: 2_900,
    includedInTier: 3,
    sortOrder: 7,
    highlights: [
      '60 sections with auto-layout',
      'Light and dark variants',
      'Documented design tokens',
    ],
  },
  {
    slug: 'career-starter-bundle',
    title: 'Complete Career Starter Bundle',
    subtitle: 'Six products, one price',
    description:
      'The interview vault, DSA patterns, Notion Career OS, the finance tracker, the fresher playbook and the contract pack — bundled at roughly half of what they cost separately.',
    category: 'BUNDLE' as const,
    priceInr: 199_900,
    priceUsd: 4_500,
    compareAtInr: 399_400,
    compareAtUsd: 9_200,
    includedInTier: 3,
    isFeatured: true,
    sortOrder: 0,
    highlights: [
      'Six best-selling products',
      'Roughly 50% off buying separately',
      'Free updates for life',
    ],
  },
]

async function main() {
  console.log('Seeding plans...')
  for (const plan of PLANS) {
    const { highlights, ...rest } = plan
    await db.plan.upsert({
      where: { slug: plan.slug },
      create: { ...rest, highlights },
      // Razorpay plan ids are deliberately not touched here — they are written
      // by the sync script and must survive a reseed.
      update: { ...rest, highlights },
    })
  }

  console.log('Seeding products...')
  for (const product of PRODUCTS) {
    const { highlights, ...rest } = product
    await db.product.upsert({
      where: { slug: product.slug },
      create: { ...rest, highlights },
      update: { ...rest, highlights },
    })
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@careerforge.local'
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe!2026'

  await db.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: 'CareerForge Admin',
      role: 'ADMIN',
      passwordHash: await bcrypt.hash(adminPassword, 12),
      emailVerified: new Date(),
    },
    // Never reset an existing admin's password on reseed.
    update: { role: 'ADMIN' },
  })

  console.log(`
Seed complete.
  Plans:    ${PLANS.length}
  Products: ${PRODUCTS.length}
  Admin:    ${adminEmail} / ${adminPassword}

Change the admin password after first login.
`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
