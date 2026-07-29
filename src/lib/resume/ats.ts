import type { ResumeData } from '@/lib/resume/schema'

/**
 * Heuristic resume scoring.
 *
 * Deliberately a pure function with no I/O so it can run in the editor on every
 * keystroke without a server round-trip. It does not attempt to imitate any
 * specific ATS — it checks the things that consistently cause a resume to be
 * filtered out or skimmed past: missing contact details, no measurable
 * outcomes, weak verbs and thin sections.
 */

export type Check = {
  id: string
  label: string
  passed: boolean
  weight: number
  hint: string
}

export type AtsReport = {
  score: number
  checks: Check[]
  passedCount: number
}

/** Verbs that describe an outcome rather than a duty. */
const STRONG_VERBS = [
  'led', 'built', 'shipped', 'designed', 'launched', 'reduced', 'increased',
  'improved', 'cut', 'grew', 'owned', 'delivered', 'migrated', 'automated',
  'scaled', 'negotiated', 'mentored', 'rebuilt', 'introduced', 'drove',
  'created', 'developed', 'implemented', 'optimised', 'optimized', 'eliminated',
  'streamlined', 'architected', 'founded', 'recovered', 'accelerated',
]

/** Phrases that describe presence rather than contribution. */
const WEAK_PHRASES = [
  'responsible for',
  'worked on',
  'helped with',
  'involved in',
  'duties included',
  'assisted with',
  'participated in',
]

function allBullets(data: ResumeData): string[] {
  return data.experience.flatMap((job) => job.bullets).filter(Boolean)
}

function hasNumber(text: string): boolean {
  return /\d/.test(text)
}

export function scoreResume(data: ResumeData): AtsReport {
  const bullets = allBullets(data)
  const bulletText = bullets.join(' ').toLowerCase()
  const summaryWords = data.basics.summary.trim().split(/\s+/).filter(Boolean)

  const checks: Check[] = [
    {
      id: 'name',
      label: 'Name is filled in',
      passed: data.basics.fullName.trim().length > 1,
      weight: 8,
      hint: 'Add your full name at the top.',
    },
    {
      id: 'contact',
      label: 'Reachable contact details',
      passed:
        data.basics.email.includes('@') && data.basics.phone.trim().length >= 6,
      weight: 12,
      hint: 'Include both an email address and a phone number.',
    },
    {
      id: 'headline',
      label: 'Has a target job title',
      passed: data.basics.headline.trim().length >= 3,
      weight: 8,
      hint: 'Add a headline matching the role you are applying for — parsers use it.',
    },
    {
      id: 'summary',
      label: 'Summary is 30–90 words',
      passed: summaryWords.length >= 30 && summaryWords.length <= 90,
      weight: 10,
      hint: 'Aim for three or four sentences. Shorter reads thin, longer gets skipped.',
    },
    {
      id: 'experience',
      label: 'At least one role listed',
      passed: data.experience.length > 0,
      weight: 12,
      hint: 'Add your work history, most recent first. Internships count.',
    },
    {
      id: 'bulletCount',
      label: 'Roles have 2–5 bullets each',
      passed:
        data.experience.length > 0 &&
        data.experience.every((job) => job.bullets.length >= 2 && job.bullets.length <= 6),
      weight: 10,
      hint: 'Two to five bullets per role. One looks empty; eight will not be read.',
    },
    {
      id: 'metrics',
      label: 'Achievements are quantified',
      passed:
        bullets.length > 0 &&
        bullets.filter(hasNumber).length >= Math.ceil(bullets.length / 2),
      weight: 14,
      hint: 'Put numbers in at least half your bullets — percentages, volumes, timeframes, money.',
    },
    {
      id: 'verbs',
      label: 'Bullets open with strong verbs',
      passed:
        bullets.length > 0 &&
        bullets.filter((bullet) =>
          STRONG_VERBS.some((verb) =>
            bullet.trim().toLowerCase().startsWith(verb),
          ),
        ).length >= Math.ceil(bullets.length / 2),
      weight: 10,
      hint: 'Start with what you did: "Rebuilt", "Cut", "Led" — not "Worked on".',
    },
    {
      id: 'noFiller',
      label: 'Avoids filler phrasing',
      passed: !WEAK_PHRASES.some((phrase) => bulletText.includes(phrase)),
      weight: 6,
      hint: 'Replace "responsible for" and "worked on" with the actual outcome.',
    },
    {
      id: 'skills',
      label: 'Skills section present',
      passed: data.skills.some((group) => group.items.length > 0),
      weight: 6,
      hint: 'List concrete tools and technologies — this is what keyword matching reads.',
    },
    {
      id: 'education',
      label: 'Education listed',
      passed: data.education.length > 0,
      weight: 4,
      hint: 'Add your degree and institution.',
    },
  ]

  const earned = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0)
  const total = checks.reduce((sum, check) => sum + check.weight, 0)

  return {
    score: Math.round((earned / total) * 100),
    checks,
    passedCount: checks.filter((c) => c.passed).length,
  }
}

export function scoreBand(score: number): {
  label: string
  tone: 'danger' | 'warning' | 'success'
} {
  if (score >= 80) return { label: 'Strong', tone: 'success' }
  if (score >= 55) return { label: 'Needs work', tone: 'warning' }
  return { label: 'Weak', tone: 'danger' }
}
