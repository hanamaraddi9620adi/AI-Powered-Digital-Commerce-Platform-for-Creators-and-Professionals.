'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'
import { CURRENCY_COOKIE } from '@/lib/currency'
import { currencySchema } from '@/lib/validation'

/**
 * Persist a visitor's currency choice.
 *
 * Signed-out visitors get a cookie; signed-in users also get it written to
 * their account so the choice follows them to another device.
 */
export async function setCurrency(value: string): Promise<void> {
  const parsed = currencySchema.safeParse(value)
  if (!parsed.success) return

  const store = await cookies()
  store.set(CURRENCY_COOKIE, parsed.data, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })

  const user = await getCurrentUser()
  if (user) {
    await db.user.update({
      where: { id: user.id },
      data: { preferredCurrency: parsed.data },
    })
  }

  revalidatePath('/', 'layout')
}
