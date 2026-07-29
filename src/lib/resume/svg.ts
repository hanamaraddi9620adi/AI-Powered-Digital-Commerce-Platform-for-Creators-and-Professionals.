import type { ResumeData } from '@/lib/resume/schema'
import { dateRange } from '@/lib/resume/schema'
import type { TemplateLayout } from '@/lib/resume/templates'

/**
 * Renders resume content to a self-contained SVG page.
 *
 * SVG is used rather than HTML because it can be rasterised by sharp on the
 * server with no browser involved — which is what makes the locked preview
 * possible on serverless. The output is flattened to pixels before it reaches
 * the client, so there is no DOM to inspect and no text layer to copy.
 */

const PAGE_W = 794 // A4 at 96dpi
const PAGE_H = 1123
const MARGIN = 52

const INK = '#0f172a'
const BODY = '#334155'
const MUTED = '#64748b'
const RULE = '#e2e8f0'

/** SVG is XML — unescaped user text would corrupt the document. */
export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Approximate text width.
 *
 * SVG has no automatic wrapping, so lines must be broken before they are
 * emitted. Measuring properly would mean loading font metrics; for preview
 * rendering a per-weight average advance is close enough that lines land
 * within a few pixels of the intended column.
 */
function measure(text: string, fontSize: number, bold = false): number {
  return text.length * fontSize * (bold ? 0.56 : 0.505)
}

function wrap(text: string, maxWidth: number, fontSize: number, bold = false): string[] {
  if (!text) return []

  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (measure(candidate, fontSize, bold) <= maxWidth || !line) {
      line = candidate
    } else {
      lines.push(line)
      line = word
    }
  }

  if (line) lines.push(line)
  return lines
}

type TextOpts = {
  size?: number
  weight?: number
  fill?: string
  anchor?: 'start' | 'middle' | 'end'
  spacing?: number
  opacity?: number
}

function text(x: number, y: number, content: string, opts: TextOpts = {}): string {
  const {
    size = 10,
    weight = 400,
    fill = BODY,
    anchor = 'start',
    spacing = 0,
    opacity = 1,
  } = opts

  return (
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" ` +
    `fill="${fill}" text-anchor="${anchor}"` +
    (spacing ? ` letter-spacing="${spacing}"` : '') +
    (opacity !== 1 ? ` opacity="${opacity}"` : '') +
    `>${esc(content)}</text>`
  )
}

function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  opacity = 1,
): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${
    opacity !== 1 ? ` opacity="${opacity}"` : ''
  }/>`
}

export type SvgRenderOptions = {
  data: ResumeData
  layout: TemplateLayout
  accent: string
  fontStack: string
}

export function renderResumeSvg(options: SvgRenderOptions): string {
  const { data, layout, accent, fontStack } = options

  const body =
    layout === 'sidebar' || layout === 'split'
      ? renderSidebar(data, accent)
      : renderClassic(data, accent, layout === 'compact')

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}">`,
    `<style>text{font-family:${esc(fontStack)};}</style>`,
    rect(0, 0, PAGE_W, PAGE_H, '#ffffff'),
    body,
    '</svg>',
  ].join('')
}

// ---------------------------------------------------------------------------
// Shared blocks
// ---------------------------------------------------------------------------

function contactLine(data: ResumeData): string {
  return [
    data.basics.email,
    data.basics.phone,
    data.basics.location,
    data.basics.website,
  ]
    .filter(Boolean)
    .join('  ·  ')
}

function sectionHeading(
  x: number,
  y: number,
  label: string,
  accent: string,
  width: number,
): { svg: string; y: number } {
  return {
    svg:
      text(x, y, label.toUpperCase(), {
        size: 9.5,
        weight: 700,
        fill: accent,
        spacing: 1.4,
      }) +
      `<line x1="${x}" y1="${y + 6}" x2="${x + width}" y2="${y + 6}" stroke="${RULE}" stroke-width="1"/>`,
    y: y + 20,
  }
}

function renderExperience(
  data: ResumeData,
  x: number,
  startY: number,
  width: number,
  accent: string,
  compact: boolean,
): { svg: string; y: number } {
  const parts: string[] = []
  let y = startY

  for (const job of data.experience) {
    if (y > PAGE_H - 80) break

    const dates = dateRange(job.startDate, job.endDate, job.current)
    parts.push(text(x, y, job.role, { size: 11.8, weight: 600, fill: INK }))
    if (dates) {
      parts.push(
        text(x + width, y, dates, {
          size: 9.2,
          fill: MUTED,
          anchor: 'end',
        }),
      )
    }
    y += 14

    const org = [job.company, job.location].filter(Boolean).join(' · ')
    if (org) {
      parts.push(text(x, y, org, { size: 10.2, weight: 500, fill: accent }))
      y += compact ? 12 : 14
    }

    for (const bullet of job.bullets) {
      const lines = wrap(bullet, width - 12, 9.8)
      for (const [index, line] of lines.entries()) {
        if (y > PAGE_H - 60) break
        if (index === 0) {
          parts.push(text(x + 1, y, '•', { size: 9.8, fill: accent }))
        }
        parts.push(text(x + 12, y, line, { size: 9.8, fill: BODY }))
        y += 12.4
      }
      y += 2
    }

    y += compact ? 6 : 11
  }

  return { svg: parts.join(''), y }
}

function renderSkillsInline(
  data: ResumeData,
  x: number,
  startY: number,
  width: number,
  accent: string,
): { svg: string; y: number } {
  const parts: string[] = []
  let y = startY

  for (const group of data.skills) {
    if (y > PAGE_H - 60) break
    const label = group.category ? `${group.category}: ` : ''
    const lines = wrap(label + group.items.join(', '), width, 9.8)
    for (const line of lines) {
      parts.push(text(x, y, line, { size: 9.8, fill: BODY }))
      y += 12.6
    }
    y += 4
  }

  return { svg: parts.join(''), y }
}

// ---------------------------------------------------------------------------
// Classic: single column
// ---------------------------------------------------------------------------

function renderClassic(
  data: ResumeData,
  accent: string,
  compact: boolean,
): string {
  const x = MARGIN
  const width = PAGE_W - MARGIN * 2
  const parts: string[] = []
  let y = MARGIN + 26

  parts.push(
    text(x, y, data.basics.fullName || 'Your Name', {
      size: 30,
      weight: 700,
      fill: INK,
    }),
  )
  y += 20

  if (data.basics.headline) {
    parts.push(
      text(x, y, data.basics.headline, {
        size: 13,
        weight: 500,
        fill: accent,
        spacing: 0.2,
      }),
    )
    y += 17
  }

  const contact = contactLine(data)
  if (contact) {
    parts.push(text(x, y, contact, { size: 9.4, fill: MUTED }))
    y += 10
  }

  parts.push(rect(x, y, 46, 2.5, accent))
  y += 26

  for (const section of data.sectionOrder) {
    if (y > PAGE_H - 90) break

    if (section === 'summary' && data.basics.summary) {
      const head = sectionHeading(x, y, 'Profile', accent, width)
      parts.push(head.svg)
      y = head.y
      for (const line of wrap(data.basics.summary, width, 9.9)) {
        parts.push(text(x, y, line, { size: 9.9, fill: BODY }))
        y += 12.8
      }
      y += 14
    }

    if (section === 'experience' && data.experience.length) {
      const head = sectionHeading(x, y, 'Experience', accent, width)
      parts.push(head.svg)
      const block = renderExperience(data, x, head.y, width, accent, compact)
      parts.push(block.svg)
      y = block.y + 6
    }

    if (section === 'skills' && data.skills.length) {
      const head = sectionHeading(x, y, 'Skills', accent, width)
      parts.push(head.svg)
      const block = renderSkillsInline(data, x, head.y, width, accent)
      parts.push(block.svg)
      y = block.y + 10
    }

    if (section === 'education' && data.education.length) {
      const head = sectionHeading(x, y, 'Education', accent, width)
      parts.push(head.svg)
      y = head.y
      for (const edu of data.education) {
        if (y > PAGE_H - 60) break
        const degree = [edu.degree, edu.field].filter(Boolean).join(', ')
        parts.push(text(x, y, degree || edu.institution, { size: 11, weight: 600, fill: INK }))
        const range = dateRange(edu.startDate, edu.endDate, false)
        if (range) {
          parts.push(text(x + width, y, range, { size: 9.2, fill: MUTED, anchor: 'end' }))
        }
        y += 13
        const line = [edu.institution, edu.score].filter(Boolean).join(' · ')
        if (line) {
          parts.push(text(x, y, line, { size: 9.8, fill: BODY }))
          y += 14
        }
        y += 4
      }
      y += 8
    }

    if (section === 'projects' && data.projects.length) {
      const head = sectionHeading(x, y, 'Projects', accent, width)
      parts.push(head.svg)
      y = head.y
      for (const project of data.projects) {
        if (y > PAGE_H - 60) break
        parts.push(text(x, y, project.name, { size: 11, weight: 600, fill: INK }))
        y += 13
        for (const line of wrap(project.description, width, 9.7)) {
          parts.push(text(x, y, line, { size: 9.7, fill: BODY }))
          y += 12.2
        }
        if (project.tech.length) {
          parts.push(
            text(x, y, project.tech.join(' · '), { size: 9.2, fill: accent }),
          )
          y += 13
        }
        y += 6
      }
      y += 6
    }

    if (section === 'certifications' && data.certifications.length) {
      const head = sectionHeading(x, y, 'Certifications', accent, width)
      parts.push(head.svg)
      y = head.y
      for (const cert of data.certifications) {
        if (y > PAGE_H - 50) break
        parts.push(text(x, y, cert.name, { size: 10.2, weight: 500, fill: INK }))
        const meta = [cert.issuer, cert.date].filter(Boolean).join(' · ')
        if (meta) {
          parts.push(text(x + width, y, meta, { size: 9.2, fill: MUTED, anchor: 'end' }))
        }
        y += 15
      }
    }
  }

  return parts.join('')
}

// ---------------------------------------------------------------------------
// Sidebar: left rail plus main column
// ---------------------------------------------------------------------------

function renderSidebar(data: ResumeData, accent: string): string {
  const railW = 248
  const railX = 34
  const mainX = railW + 58
  const mainW = PAGE_W - mainX - MARGIN
  const parts: string[] = []

  // Header band spanning the full page width.
  parts.push(rect(0, 0, PAGE_W, 132, accent))
  parts.push(
    text(railX, 62, data.basics.fullName || 'Your Name', {
      size: 29,
      weight: 700,
      fill: '#ffffff',
    }),
  )
  if (data.basics.headline) {
    parts.push(
      text(railX, 86, data.basics.headline, {
        size: 12.5,
        weight: 500,
        fill: '#ffffff',
        opacity: 0.88,
      }),
    )
  }
  const contact = contactLine(data)
  if (contact) {
    parts.push(
      text(railX, 108, contact, { size: 9.2, fill: '#ffffff', opacity: 0.78 }),
    )
  }

  // Rail background.
  parts.push(rect(0, 132, railW + 24, PAGE_H - 132, accent, 0.05))

  let railY = 170

  if (data.skills.length) {
    const head = sectionHeading(railX, railY, 'Skills', accent, railW - 40)
    parts.push(head.svg)
    railY = head.y
    for (const group of data.skills) {
      if (railY > PAGE_H - 60) break
      if (group.category) {
        parts.push(
          text(railX, railY, group.category, { size: 9.8, weight: 600, fill: INK }),
        )
        railY += 12.5
      }
      for (const line of wrap(group.items.join(', '), railW - 46, 9.4)) {
        parts.push(text(railX, railY, line, { size: 9.4, fill: BODY }))
        railY += 12
      }
      railY += 7
    }
    railY += 8
  }

  if (data.education.length) {
    const head = sectionHeading(railX, railY, 'Education', accent, railW - 40)
    parts.push(head.svg)
    railY = head.y
    for (const edu of data.education) {
      if (railY > PAGE_H - 50) break
      const degree = [edu.degree, edu.field].filter(Boolean).join(', ')
      for (const line of wrap(degree, railW - 46, 9.8, true)) {
        parts.push(text(railX, railY, line, { size: 9.8, weight: 600, fill: INK }))
        railY += 12.4
      }
      for (const line of wrap(edu.institution, railW - 46, 9.3)) {
        parts.push(text(railX, railY, line, { size: 9.3, fill: BODY }))
        railY += 11.8
      }
      const meta = [dateRange(edu.startDate, edu.endDate, false), edu.score]
        .filter(Boolean)
        .join(' · ')
      if (meta) {
        parts.push(text(railX, railY, meta, { size: 9, fill: MUTED }))
        railY += 12
      }
      railY += 8
    }
    railY += 6
  }

  if (data.certifications.length && railY < PAGE_H - 120) {
    const head = sectionHeading(railX, railY, 'Certifications', accent, railW - 40)
    parts.push(head.svg)
    railY = head.y
    for (const cert of data.certifications) {
      if (railY > PAGE_H - 50) break
      for (const line of wrap(cert.name, railW - 46, 9.5)) {
        parts.push(text(railX, railY, line, { size: 9.5, weight: 500, fill: INK }))
        railY += 12
      }
      if (cert.issuer) {
        parts.push(text(railX, railY, cert.issuer, { size: 9, fill: MUTED }))
        railY += 12
      }
      railY += 6
    }
  }

  let mainY = 170

  if (data.basics.summary) {
    const head = sectionHeading(mainX, mainY, 'Profile', accent, mainW)
    parts.push(head.svg)
    mainY = head.y
    for (const line of wrap(data.basics.summary, mainW, 9.9)) {
      parts.push(text(mainX, mainY, line, { size: 9.9, fill: BODY }))
      mainY += 12.8
    }
    mainY += 16
  }

  if (data.experience.length) {
    const head = sectionHeading(mainX, mainY, 'Experience', accent, mainW)
    parts.push(head.svg)
    const block = renderExperience(data, mainX, head.y, mainW, accent, false)
    parts.push(block.svg)
    mainY = block.y + 8
  }

  if (data.projects.length && mainY < PAGE_H - 120) {
    const head = sectionHeading(mainX, mainY, 'Projects', accent, mainW)
    parts.push(head.svg)
    mainY = head.y
    for (const project of data.projects) {
      if (mainY > PAGE_H - 60) break
      parts.push(text(mainX, mainY, project.name, { size: 11, weight: 600, fill: INK }))
      mainY += 13
      for (const line of wrap(project.description, mainW, 9.7)) {
        parts.push(text(mainX, mainY, line, { size: 9.7, fill: BODY }))
        mainY += 12.2
      }
      mainY += 8
    }
  }

  return parts.join('')
}

export const PAGE_SIZE = { width: PAGE_W, height: PAGE_H } as const
