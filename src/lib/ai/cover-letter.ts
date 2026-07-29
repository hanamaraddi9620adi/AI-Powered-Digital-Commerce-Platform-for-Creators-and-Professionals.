import 'server-only'
import { z } from 'zod'
import { anthropic, AI_MODEL } from '@/lib/ai/client'
import type { ResumeData } from '@/lib/resume/schema'

/** Credits charged per generation. One call produces both outputs. */
export const COVER_LETTER_COST = 5

const resultSchema = z.object({
  letter: z.string().min(40),
  matchScore: z.number().min(0).max(100),
  strengths: z.array(z.string()).max(6).default([]),
  gaps: z.array(z.string()).max(6).default([]),
  keywordsMissing: z.array(z.string()).max(12).default([]),
})

export type CoverLetterResult = z.infer<typeof resultSchema>

/** Flatten a resume into the plain text the model reasons over. */
function resumeToText(data: ResumeData): string {
  const parts: string[] = []

  parts.push(`Name: ${data.basics.fullName}`)
  if (data.basics.headline) parts.push(`Current title: ${data.basics.headline}`)
  if (data.basics.location) parts.push(`Location: ${data.basics.location}`)
  if (data.basics.summary) parts.push(`Summary: ${data.basics.summary}`)

  if (data.experience.length) {
    parts.push('\nExperience:')
    for (const job of data.experience) {
      const when = [job.startDate, job.current ? 'Present' : job.endDate]
        .filter(Boolean)
        .join(' to ')
      parts.push(`- ${job.role} at ${job.company} (${when})`)
      for (const bullet of job.bullets.filter(Boolean)) {
        parts.push(`  * ${bullet}`)
      }
    }
  }

  if (data.skills.length) {
    parts.push('\nSkills:')
    for (const group of data.skills) {
      parts.push(`- ${group.category}: ${group.items.join(', ')}`)
    }
  }

  if (data.education.length) {
    parts.push('\nEducation:')
    for (const edu of data.education) {
      parts.push(
        `- ${[edu.degree, edu.field].filter(Boolean).join(', ')}, ${edu.institution} (${edu.endDate})`,
      )
    }
  }

  if (data.projects.length) {
    parts.push('\nProjects:')
    for (const project of data.projects) {
      parts.push(`- ${project.name}: ${project.description}`)
    }
  }

  return parts.join('\n')
}

const SYSTEM_PROMPT = `You write job application cover letters and assess how well a candidate matches a role.

Rules you must follow:
- Only use facts present in the candidate's resume. Never invent employers, dates, degrees, certifications or metrics. If the resume lacks something the job asks for, treat it as a gap rather than filling it in.
- Write in plain, direct British-neutral English. No "I am writing to express my keen interest", no "esteemed organisation", no thesaurus padding.
- 220-320 words, three or four short paragraphs, no bullet lists inside the letter.
- Open with the specific reason this candidate fits this role, not a restatement of the job title.
- Reference at most two concrete achievements, quoted accurately from the resume, and connect each to a requirement in the posting.
- Close with a plain, confident sign-off. No begging, no "at your earliest convenience".
- Do not include the date, postal addresses, or a letterhead. Start at the salutation.

For the assessment: score honestly. A candidate missing most core requirements should score low. Do not inflate to be encouraging.

Respond with a single JSON object and nothing else:
{
  "letter": "the full cover letter text",
  "matchScore": 0-100,
  "strengths": ["specific requirement the candidate clearly meets", ...],
  "gaps": ["requirement they do not evidence", ...],
  "keywordsMissing": ["term from the posting absent from the resume", ...]
}`

export async function generateCoverLetter(input: {
  resume: ResumeData
  jobTitle: string
  company: string
  jobDescription: string
  tone?: string
}): Promise<CoverLetterResult> {
  const response = await anthropic().messages.create({
    model: AI_MODEL,
    max_tokens: 2000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `ROLE: ${input.jobTitle}
COMPANY: ${input.company}
${input.tone ? `PREFERRED TONE: ${input.tone}` : ''}

JOB DESCRIPTION:
${input.jobDescription}

CANDIDATE RESUME:
${resumeToText(input.resume)}`,
      },
      // Prefilling the opening brace pushes the model straight into JSON and
      // stops it prefacing the object with commentary.
      { role: 'assistant', content: '{' },
    ],
  })

  const block = response.content[0]
  const raw = block && block.type === 'text' ? `{${block.text}` : ''

  return parseResult(raw)
}

function parseResult(raw: string): CoverLetterResult {
  // The model occasionally wraps JSON in a fence despite instructions; take the
  // outermost braces rather than failing the whole request over formatting.
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')

  if (start === -1 || end <= start) {
    throw new Error('The AI response could not be read. Please try again.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw.slice(start, end + 1))
  } catch {
    throw new Error('The AI response could not be read. Please try again.')
  }

  const result = resultSchema.safeParse(parsed)
  if (!result.success) {
    throw new Error('The AI response was incomplete. Please try again.')
  }

  return result.data
}
