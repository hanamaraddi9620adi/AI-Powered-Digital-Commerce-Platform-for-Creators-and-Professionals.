/**
 * Everything name-facing lives here so rebranding is one file, not a
 * find-and-replace across the codebase.
 */
export const BRAND = {
  name: 'CareerForge',
  legalName: 'CareerForge',
  tagline: 'Get hired faster.',
  description:
    'Build an ATS-ready resume, write tailored cover letters with AI, publish a portfolio and get the career toolkit that gets you hired.',
  supportEmail: 'support@careerforge.app',
  social: {
    twitter: '',
    linkedin: '',
    instagram: '',
  },
} as const

export const NAV_LINKS = [
  { href: '/templates', label: 'Templates' },
  { href: '/store', label: 'Store' },
  { href: '/pricing', label: 'Pricing' },
] as const
