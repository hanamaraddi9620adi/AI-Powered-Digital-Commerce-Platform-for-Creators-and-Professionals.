import { z } from 'zod'

/** Same bounded-field reasoning as the resume schema: this is stored as JSON. */
const text = (max: number) => z.string().trim().max(max).default('')

export const portfolioLinkSchema = z.object({
  id: z.string().max(40),
  label: text(40),
  url: text(200),
})

export const portfolioProjectSchema = z.object({
  id: z.string().max(40),
  name: text(90),
  description: text(400),
  url: text(200),
  tags: z.array(z.string().trim().max(30)).max(10).default([]),
})

export const portfolioDataSchema = z.object({
  displayName: text(80),
  headline: text(120),
  bio: z.string().trim().max(1200).default(''),
  location: text(80),
  email: text(120),
  availability: text(80),
  links: z.array(portfolioLinkSchema).max(8).default([]),
  projects: z.array(portfolioProjectSchema).max(12).default([]),
  skills: z.array(z.string().trim().max(40)).max(30).default([]),
})

export type PortfolioData = z.infer<typeof portfolioDataSchema>

export function parsePortfolioData(value: unknown): PortfolioData {
  const result = portfolioDataSchema.safeParse(value)
  return result.success ? result.data : portfolioDataSchema.parse({})
}

export const PORTFOLIO_THEMES = [
  { id: 'minimal', name: 'Minimal', accent: '#0f172a' },
  { id: 'indigo', name: 'Indigo', accent: '#4f46e5' },
  { id: 'forest', name: 'Forest', accent: '#16a34a' },
  { id: 'ember', name: 'Ember', accent: '#ea580c' },
] as const

export function themeAccent(id: string): string {
  return PORTFOLIO_THEMES.find((t) => t.id === id)?.accent ?? '#0f172a'
}

/**
 * Subdomain rules.
 *
 * Lowercase alphanumeric and hyphens only, which keeps these valid as DNS
 * labels for when they become real subdomains rather than path segments.
 */
export const subdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'At least 3 characters')
  .max(30, 'At most 30 characters')
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    'Letters, numbers and hyphens only — cannot start or end with a hyphen',
  )

/** Names that would collide with our own routes or look official. */
const RESERVED = new Set([
  'www', 'api', 'app', 'admin', 'dashboard', 'store', 'pricing', 'login',
  'signup', 'templates', 'support', 'help', 'blog', 'mail', 'billing',
  'static', 'assets', 'cdn', 'careerforge', 'about', 'contact', 'legal', 'p',
])

export function isReservedSubdomain(value: string): boolean {
  return RESERVED.has(value.toLowerCase())
}
