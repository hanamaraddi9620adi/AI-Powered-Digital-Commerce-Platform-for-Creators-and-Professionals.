'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/auth/session'
import { can, getAccess } from '@/lib/entitlements'
import {
  isReservedSubdomain,
  portfolioDataSchema,
  subdomainSchema,
} from '@/lib/portfolio/schema'

export type PortfolioResult = { ok: boolean; error?: string; message?: string }

const saveSchema = z.object({
  id: z.string().max(40).optional(),
  subdomain: subdomainSchema,
  theme: z.string().max(30),
  isPublished: z.boolean(),
  data: portfolioDataSchema,
})

export async function savePortfolio(
  input: z.input<typeof saveSchema>,
): Promise<PortfolioResult> {
  const user = await requireUser('/dashboard/portfolio')
  const access = await getAccess()

  if (!can(access, 'portfolio.create')) {
    return { ok: false, error: 'Portfolio publishing needs a Pro plan or above.' }
  }

  const parsed = saveSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Check the fields.',
    }
  }

  const { id, subdomain, theme, isPublished, data } = parsed.data

  if (isReservedSubdomain(subdomain)) {
    return { ok: false, error: 'That address is reserved. Pick another.' }
  }

  // Scoped to this user, so a foreign id cannot be edited by guessing it.
  const existing = id
    ? await db.portfolioSite.findFirst({
        where: { id, userId: user.id },
        select: { id: true },
      })
    : null

  const taken = await db.portfolioSite.findFirst({
    where: { subdomain, ...(existing ? { NOT: { id: existing.id } } : {}) },
    select: { id: true },
  })

  if (taken) {
    return { ok: false, error: 'That address is already taken.' }
  }

  if (!existing) {
    const limit = access.plan?.maxPortfolios ?? 0
    if (limit >= 0) {
      const count = await db.portfolioSite.count({ where: { userId: user.id } })
      if (count >= limit) {
        return {
          ok: false,
          error: `Your plan allows ${limit} portfolio site${limit === 1 ? '' : 's'}.`,
        }
      }
    }

    await db.portfolioSite.create({
      data: {
        userId: user.id,
        subdomain,
        theme,
        data,
        isPublished,
        publishedAt: isPublished ? new Date() : null,
      },
    })
  } else {
    await db.portfolioSite.update({
      where: { id: existing.id },
      data: {
        subdomain,
        theme,
        data,
        isPublished,
        publishedAt: isPublished ? new Date() : null,
      },
    })
  }

  revalidatePath('/dashboard/portfolio')
  revalidatePath(`/p/${subdomain}`)

  return {
    ok: true,
    message: isPublished
      ? `Published. Your site is live at /p/${subdomain}`
      : 'Saved as a draft.',
  }
}
