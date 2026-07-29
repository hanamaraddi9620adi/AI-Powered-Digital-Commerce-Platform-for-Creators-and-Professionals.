import { z } from 'zod'

/**
 * Resume content.
 *
 * Every string is length-bounded and every array is capped. These rows are
 * stored as JSON, and without limits a single account could push megabytes per
 * save — which is both a storage problem and a way to make PDF rendering hang.
 * The caps sit far above what a real resume needs.
 */

const shortText = (max: number) => z.string().trim().max(max).default('')

/** Free-form so users can write "2023", "Mar 2023" or "2023-03". */
const dateText = z.string().trim().max(24).default('')

export const experienceSchema = z.object({
  id: z.string().max(40),
  company: shortText(90),
  role: shortText(90),
  location: shortText(60),
  startDate: dateText,
  endDate: dateText,
  current: z.boolean().default(false),
  bullets: z.array(z.string().trim().max(400)).max(12).default([]),
})

export const educationSchema = z.object({
  id: z.string().max(40),
  institution: shortText(120),
  degree: shortText(90),
  field: shortText(90),
  startDate: dateText,
  endDate: dateText,
  score: shortText(40),
})

export const skillGroupSchema = z.object({
  id: z.string().max(40),
  category: shortText(60),
  items: z.array(z.string().trim().max(50)).max(30).default([]),
})

export const projectSchema = z.object({
  id: z.string().max(40),
  name: shortText(90),
  description: shortText(400),
  link: shortText(200),
  tech: z.array(z.string().trim().max(40)).max(20).default([]),
})

export const certificationSchema = z.object({
  id: z.string().max(40),
  name: shortText(120),
  issuer: shortText(90),
  date: dateText,
  link: shortText(200),
})

export const SECTION_KEYS = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

export const resumeDataSchema = z.object({
  basics: z
    .object({
      fullName: shortText(80),
      headline: shortText(120),
      email: shortText(120),
      phone: shortText(40),
      location: shortText(80),
      website: shortText(200),
      linkedin: shortText(200),
      github: shortText(200),
      summary: z.string().trim().max(1500).default(''),
    })
    .default({
      fullName: '',
      headline: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      linkedin: '',
      github: '',
      summary: '',
    }),
  experience: z.array(experienceSchema).max(20).default([]),
  education: z.array(educationSchema).max(10).default([]),
  skills: z.array(skillGroupSchema).max(12).default([]),
  projects: z.array(projectSchema).max(15).default([]),
  certifications: z.array(certificationSchema).max(15).default([]),
  sectionOrder: z
    .array(z.enum(SECTION_KEYS))
    .max(SECTION_KEYS.length)
    .default([...SECTION_KEYS]),
})

export type ResumeData = z.infer<typeof resumeDataSchema>
export type Experience = z.infer<typeof experienceSchema>
export type Education = z.infer<typeof educationSchema>
export type SkillGroup = z.infer<typeof skillGroupSchema>
export type Project = z.infer<typeof projectSchema>
export type Certification = z.infer<typeof certificationSchema>

/**
 * Coerce anything read from the database into valid shape.
 *
 * Rows written by an older version of the schema should degrade to defaults
 * rather than crash the editor, so this never throws.
 */
export function parseResumeData(value: unknown): ResumeData {
  const result = resumeDataSchema.safeParse(value)
  if (result.success) return result.data
  return resumeDataSchema.parse({})
}

export function emptyResumeData(): ResumeData {
  return resumeDataSchema.parse({})
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10)
}

/** Format a start/end pair for display, tolerating missing values. */
export function dateRange(
  start: string,
  end: string,
  current: boolean,
): string {
  const to = current ? 'Present' : end
  if (start && to) return `${start} — ${to}`
  return start || to || ''
}
