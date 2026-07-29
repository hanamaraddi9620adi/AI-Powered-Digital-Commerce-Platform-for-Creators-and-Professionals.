import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/session'
import { resolveCurrency } from '@/lib/money'
import type { Currency } from '@/generated/prisma/enums'

const COOKIE = 'cf_currency'

/**
 * Decide which currency to quote a visitor in.
 *
 * Order of precedence: an explicit choice they made this session, then their
 * saved account preference, then the country the CDN reports, then USD. An
 * explicit choice has to win — someone browsing from India who switched to USD
 * should not be flipped back on every navigation.
 */
export const getRequestCurrency = cache(async (): Promise<Currency> => {
  const store = await cookies()
  const chosen = store.get(COOKIE)?.value
  if (chosen === 'INR' || chosen === 'USD') return chosen

  const user = await getCurrentUser()
  if (user?.preferredCurrency) return user.preferredCurrency

  const requestHeaders = await headers()

  return resolveCurrency({
    preferred: null,
    countryCode: user?.countryCode ?? null,
    // Vercel attaches this at the edge; other hosts commonly use the
    // Cloudflare equivalent.
    requestCountry:
      requestHeaders.get('x-vercel-ip-country') ??
      requestHeaders.get('cf-ipcountry'),
  })
})

export const CURRENCY_COOKIE = COOKIE
