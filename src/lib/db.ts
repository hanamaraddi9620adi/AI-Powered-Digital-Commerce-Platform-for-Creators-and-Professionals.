import { PrismaClient } from '@/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { env, isProduction } from '@/lib/env'

/**
 * Prisma 7 talks to Postgres through a driver adapter rather than the old Rust
 * query engine, so the pg pool is ours to manage.
 *
 * The client is cached on globalThis because Next.js re-evaluates modules on
 * every hot reload in development; without this each save would open a new
 * pool and exhaust Postgres connections within a few minutes.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createClient() {
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL })

  return new PrismaClient({
    adapter,
    log: isProduction ? ['error'] : ['error', 'warn'],
  })
}

export const db = globalForPrisma.prisma ?? createClient()

if (!isProduction) globalForPrisma.prisma = db
