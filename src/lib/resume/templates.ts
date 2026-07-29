/**
 * Resume template registry.
 *
 * Templates live in code rather than the database because each one is a
 * renderer, not a row. `minTier` is advisory metadata for the gallery — the
 * binding check happens server-side in the entitlement engine before any
 * export or editor access is granted.
 */

export type TemplateLayout = 'classic' | 'sidebar' | 'split' | 'compact'

export type ResumeTemplate = {
  id: string
  name: string
  description: string
  bestFor: string
  layout: TemplateLayout
  /** Minimum plan tier required to use this template. 1 = any paid plan. */
  minTier: number
  accent: string
  /** Shown as a badge in the gallery. */
  badge?: string
}

export const RESUME_TEMPLATES: ResumeTemplate[] = [
  {
    id: 'aurora',
    name: 'Aurora',
    description:
      'A clean single-column layout with a bold name block. Parses reliably in every ATS we have tested.',
    bestFor: 'Software, analytics and product roles',
    layout: 'classic',
    minTier: 1,
    accent: '#4f46e5',
    badge: 'Most popular',
  },
  {
    id: 'meridian',
    name: 'Meridian',
    description:
      'Sidebar for contact details and skills, with experience given the full main column.',
    bestFor: 'Designers and marketers',
    layout: 'sidebar',
    minTier: 1,
    accent: '#0891b2',
  },
  {
    id: 'atlas',
    name: 'Atlas',
    description:
      'Restrained, typographic and serif-led. Reads as senior without trying.',
    bestFor: 'Consulting, finance and law',
    layout: 'classic',
    minTier: 1,
    accent: '#0f172a',
  },
  {
    id: 'verve',
    name: 'Verve',
    description:
      'A colour-blocked header with generous spacing. Stands out in a stack of PDFs.',
    bestFor: 'Creative and brand roles',
    layout: 'split',
    minTier: 2,
    accent: '#db2777',
    badge: 'Pro',
  },
  {
    id: 'monolith',
    name: 'Monolith',
    description:
      'Dense two-column layout that fits a long career onto a single page.',
    bestFor: 'Senior engineers with 8+ years',
    layout: 'split',
    minTier: 2,
    accent: '#16a34a',
    badge: 'Pro',
  },
  {
    id: 'quill',
    name: 'Quill',
    description:
      'Editorial spacing and a understated rule system. Quiet, confident and very readable.',
    bestFor: 'Research, academia and writing',
    layout: 'compact',
    minTier: 2,
    accent: '#7c3aed',
    badge: 'Pro',
  },
  {
    id: 'summit',
    name: 'Summit',
    description:
      'Executive layout that leads with a impact summary and selected achievements.',
    bestFor: 'Leadership and director roles',
    layout: 'classic',
    minTier: 3,
    accent: '#b45309',
    badge: 'Elite',
  },
  {
    id: 'nova',
    name: 'Nova',
    description:
      'Modern split layout with a subtle accent spine and metric-forward bullets.',
    bestFor: 'Growth, data and PM roles',
    layout: 'split',
    minTier: 3,
    accent: '#2563eb',
    badge: 'Elite',
  },
]

export const DEFAULT_TEMPLATE_ID = 'aurora'

export function getTemplate(id: string): ResumeTemplate {
  return (
    RESUME_TEMPLATES.find((t) => t.id === id) ??
    RESUME_TEMPLATES.find((t) => t.id === DEFAULT_TEMPLATE_ID)!
  )
}

export function templatesForTier(tier: number): ResumeTemplate[] {
  return RESUME_TEMPLATES.filter((t) => t.minTier <= tier)
}

export const FONT_OPTIONS = [
  { id: 'inter', name: 'Inter', stack: 'Inter, Helvetica, Arial, sans-serif' },
  { id: 'source', name: 'Source Sans', stack: 'Source Sans 3, Helvetica, sans-serif' },
  { id: 'merriweather', name: 'Merriweather', stack: 'Merriweather, Georgia, serif' },
  { id: 'jetbrains', name: 'JetBrains Mono', stack: 'JetBrains Mono, Consolas, monospace' },
] as const

export function fontStack(id: string): string {
  return (
    FONT_OPTIONS.find((f) => f.id === id)?.stack ?? FONT_OPTIONS[0].stack
  )
}

export const ACCENT_PRESETS = [
  '#4f46e5',
  '#0891b2',
  '#0f172a',
  '#db2777',
  '#16a34a',
  '#7c3aed',
  '#b45309',
  '#dc2626',
] as const
