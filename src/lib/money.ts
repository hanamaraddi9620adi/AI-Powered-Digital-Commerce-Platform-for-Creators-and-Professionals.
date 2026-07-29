import type { Currency } from '@/generated/prisma/enums'

/**
 * All monetary amounts in this codebase are integers in the currency's
 * smallest unit — paise for INR, cents for USD. Razorpay's API expects exactly
 * that, and it sidesteps the rounding errors that come from storing money as a
 * float.
 */

export type BillingInterval = 'MONTHLY' | 'YEARLY'

export const CURRENCIES: Currency[] = ['INR', 'USD']

const MINOR_UNITS: Record<Currency, number> = { INR: 100, USD: 100 }

export const CURRENCY_SYMBOL: Record<Currency, string> = { INR: '₹', USD: '$' }

const LOCALE: Record<Currency, string> = { INR: 'en-IN', USD: 'en-US' }

/**
 * Format for display. Fractional units are dropped when the amount is whole,
 * because "₹499" reads as a price and "₹499.00" reads as an invoice line.
 */
export function formatMoney(minorAmount: number, currency: Currency): string {
  const major = minorAmount / MINOR_UNITS[currency]
  const hasFraction = minorAmount % MINOR_UNITS[currency] !== 0

  return new Intl.NumberFormat(LOCALE[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(major)
}

/** India gets rupees; everyone else is quoted in dollars. */
export function currencyForCountry(countryCode?: string | null): Currency {
  return countryCode?.toUpperCase() === 'IN' ? 'INR' : 'USD'
}

/**
 * Choose the currency to price a visitor in.
 *
 * An explicit user preference always wins. Otherwise we infer from the country
 * header the host attaches to the request, defaulting to USD, since the wider
 * audience is international.
 */
export function resolveCurrency(input: {
  preferred?: Currency | null
  countryCode?: string | null
  requestCountry?: string | null
}): Currency {
  if (input.preferred) return input.preferred
  return currencyForCountry(input.countryCode ?? input.requestCountry)
}

type PlanPricing = {
  priceInrMonthly: number
  priceInrYearly: number
  priceUsdMonthly: number
  priceUsdYearly: number
}

export function planPrice(
  plan: PlanPricing,
  currency: Currency,
  interval: BillingInterval,
): number {
  if (currency === 'INR') {
    return interval === 'MONTHLY' ? plan.priceInrMonthly : plan.priceInrYearly
  }
  return interval === 'MONTHLY' ? plan.priceUsdMonthly : plan.priceUsdYearly
}

/** Per-month equivalent of an annual plan, for "billed yearly" copy. */
export function monthlyEquivalent(
  plan: PlanPricing,
  currency: Currency,
): number {
  return Math.round(planPrice(plan, currency, 'YEARLY') / 12)
}

/** Whole-percent saving from paying yearly, for the "save 20%" badge. */
export function yearlySavingPercent(
  plan: PlanPricing,
  currency: Currency,
): number {
  const monthly = planPrice(plan, currency, 'MONTHLY') * 12
  const yearly = planPrice(plan, currency, 'YEARLY')
  if (monthly <= 0 || yearly >= monthly) return 0
  return Math.round(((monthly - yearly) / monthly) * 100)
}

export function productPrice(
  product: { priceInr: number; priceUsd: number },
  currency: Currency,
): number {
  return currency === 'INR' ? product.priceInr : product.priceUsd
}

export function productCompareAt(
  product: { compareAtInr: number | null; compareAtUsd: number | null },
  currency: Currency,
): number | null {
  return currency === 'INR' ? product.compareAtInr : product.compareAtUsd
}

/** Round to a whole major unit so discounts never produce fractional paise. */
export function applyPercent(minorAmount: number, percent: number): number {
  if (percent <= 0) return 0
  const raw = Math.floor((minorAmount * percent) / 100)
  return Math.min(raw, minorAmount)
}
