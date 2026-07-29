import { z } from 'zod'

/**
 * Environment contract.
 *
 * Only the values needed to boot are required. Third-party integrations are
 * optional so the platform still runs — with those features visibly disabled —
 * before Razorpay, Anthropic or object storage have been set up. Failing the
 * whole app because a payment key is missing would make local development and
 * first deploys needlessly painful.
 */
const schema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  AUTH_SECRET: z
    .string()
    .min(32, 'AUTH_SECRET must be at least 32 characters'),

  APP_URL: z.url().default('http://localhost:3000'),
  NEXT_PUBLIC_ROOT_DOMAIN: z.string().default('localhost:3000'),

  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),

  ANTHROPIC_API_KEY: z.string().default(''),

  S3_ENDPOINT: z.string().default(''),
  S3_REGION: z.string().default('auto'),
  S3_BUCKET: z.string().default(''),
  S3_ACCESS_KEY_ID: z.string().default(''),
  S3_SECRET_ACCESS_KEY: z.string().default(''),

  CRON_SECRET: z.string().default(''),
})

function load() {
  const parsed = schema.safeParse(process.env)

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n')
    throw new Error(
      `Invalid environment configuration:\n${issues}\n\n` +
        'Copy .env.example to .env and fill in the required values.',
    )
  }

  return parsed.data
}

export const env = load()

/**
 * Feature availability derived from configuration.
 *
 * Routes and UI check these instead of testing for empty strings inline, so
 * "not configured yet" renders as a clear message rather than a runtime crash.
 */
export const features = {
  razorpay: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
  razorpayWebhook: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
  ai: Boolean(env.ANTHROPIC_API_KEY),
  remoteStorage: Boolean(
    env.S3_ENDPOINT &&
      env.S3_BUCKET &&
      env.S3_ACCESS_KEY_ID &&
      env.S3_SECRET_ACCESS_KEY,
  ),
} as const

export const isProduction = env.NODE_ENV === 'production'
