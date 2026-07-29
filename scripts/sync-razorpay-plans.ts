/**
 * Creates a Razorpay Plan for every (plan × currency × interval) combination
 * and records the returned ids against our own Plan rows.
 *
 * Razorpay plans are immutable and currency-specific, so each of the six
 * combinations per tier needs its own remote plan. Subscription checkout cannot
 * work until this has run.
 *
 * Idempotent: a combination that already has an id stored is skipped, so this
 * is safe to re-run after adding a tier or enabling a new currency.
 *
 * Run with: npx tsx scripts/sync-razorpay-plans.ts
 */
import 'dotenv/config'
import Razorpay from 'razorpay'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const db = new PrismaClient({ adapter })

const KEY_ID = process.env.RAZORPAY_KEY_ID ?? ''
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET ?? ''

type Combo = {
  currency: 'INR' | 'USD'
  interval: 'MONTHLY' | 'YEARLY'
  column:
    | 'rzpPlanIdInrMonthly'
    | 'rzpPlanIdInrYearly'
    | 'rzpPlanIdUsdMonthly'
    | 'rzpPlanIdUsdYearly'
  amountField:
    | 'priceInrMonthly'
    | 'priceInrYearly'
    | 'priceUsdMonthly'
    | 'priceUsdYearly'
}

const COMBOS: Combo[] = [
  { currency: 'INR', interval: 'MONTHLY', column: 'rzpPlanIdInrMonthly', amountField: 'priceInrMonthly' },
  { currency: 'INR', interval: 'YEARLY', column: 'rzpPlanIdInrYearly', amountField: 'priceInrYearly' },
  { currency: 'USD', interval: 'MONTHLY', column: 'rzpPlanIdUsdMonthly', amountField: 'priceUsdMonthly' },
  { currency: 'USD', interval: 'YEARLY', column: 'rzpPlanIdUsdYearly', amountField: 'priceUsdYearly' },
]

async function main() {
  if (!KEY_ID || !KEY_SECRET) {
    console.error(
      '\nRAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set in .env before running this.\n',
    )
    process.exit(1)
  }

  const mode = KEY_ID.startsWith('rzp_live') ? 'LIVE' : 'TEST'
  console.log(`\nSyncing plans against Razorpay in ${mode} mode.\n`)

  const razorpay = new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET })
  const plans = await db.plan.findMany({ orderBy: { sortOrder: 'asc' } })

  let created = 0
  let skipped = 0
  const failures: string[] = []

  for (const plan of plans) {
    for (const combo of COMBOS) {
      const existing = plan[combo.column]
      if (existing) {
        console.log(`  skip   ${plan.slug} ${combo.currency} ${combo.interval} → ${existing}`)
        skipped += 1
        continue
      }

      const amount = plan[combo.amountField]
      if (!amount || amount <= 0) {
        console.log(`  skip   ${plan.slug} ${combo.currency} ${combo.interval} (no price set)`)
        skipped += 1
        continue
      }

      try {
        const remote = await razorpay.plans.create({
          period: combo.interval === 'MONTHLY' ? 'monthly' : 'yearly',
          interval: 1,
          item: {
            name: `${plan.name} (${combo.currency} ${combo.interval.toLowerCase()})`,
            amount,
            currency: combo.currency,
            description: plan.tagline,
          },
          notes: { planSlug: plan.slug, interval: combo.interval },
        })

        await db.plan.update({
          where: { id: plan.id },
          data: { [combo.column]: remote.id },
        })

        console.log(`  create ${plan.slug} ${combo.currency} ${combo.interval} → ${remote.id}`)
        created += 1
      } catch (error) {
        const message =
          error instanceof Error ? error.message : JSON.stringify(error)
        console.error(`  FAIL   ${plan.slug} ${combo.currency} ${combo.interval}: ${message}`)
        failures.push(`${plan.slug} ${combo.currency} ${combo.interval}`)
      }
    }
  }

  console.log(`\nCreated ${created}, skipped ${skipped}, failed ${failures.length}.`)

  if (failures.some((f) => f.includes('USD'))) {
    console.log(
      `
USD plans failed. That normally means international payments are not enabled
on the Razorpay account yet. Request it from the Razorpay dashboard under
Account & Settings -> Payment Methods -> International. INR plans work
regardless, so the platform is still usable for Indian customers meanwhile.`,
    )
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
