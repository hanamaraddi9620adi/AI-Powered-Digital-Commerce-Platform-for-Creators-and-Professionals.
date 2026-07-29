import 'server-only'
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer'
import type { ResumeData } from '@/lib/resume/schema'
import { dateRange } from '@/lib/resume/schema'

/**
 * PDF export.
 *
 * Deliberately a separate renderer from the SVG preview. The preview is
 * rasterised to pixels precisely so it cannot be extracted; an export has the
 * opposite requirement — it must contain a real, selectable text layer, or
 * applicant tracking systems cannot parse it and the resume is silently
 * discarded. An image-based PDF would look identical and fail every screen.
 *
 * Only the 14 PDF standard fonts are used, so exports never depend on font
 * files being present in the deployment bundle.
 */

function fontFor(family: string): { body: string; bold: string } {
  if (family === 'merriweather') {
    return { body: 'Times-Roman', bold: 'Times-Bold' }
  }
  if (family === 'jetbrains') {
    return { body: 'Courier', bold: 'Courier-Bold' }
  }
  return { body: 'Helvetica', bold: 'Helvetica-Bold' }
}

function buildStyles(accent: string, family: string) {
  const font = fontFor(family)

  return StyleSheet.create({
    page: {
      paddingTop: 40,
      paddingBottom: 44,
      paddingHorizontal: 44,
      fontFamily: font.body,
      fontSize: 9.5,
      color: '#334155',
      lineHeight: 1.45,
    },
    name: { fontFamily: font.bold, fontSize: 22, color: '#0f172a' },
    headline: { fontFamily: font.bold, fontSize: 11, color: accent, marginTop: 4 },
    contact: { fontSize: 8.8, color: '#64748b', marginTop: 5 },
    rule: { height: 2, backgroundColor: accent, width: 40, marginTop: 10 },
    sectionTitle: {
      fontFamily: font.bold,
      fontSize: 9,
      color: accent,
      letterSpacing: 1.1,
      marginTop: 17,
      marginBottom: 5,
    },
    divider: { height: 0.7, backgroundColor: '#e2e8f0', marginBottom: 7 },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    jobRole: { fontFamily: font.bold, fontSize: 10.5, color: '#0f172a' },
    jobMeta: { fontSize: 8.8, color: '#64748b' },
    org: { fontSize: 9.5, color: accent, marginTop: 1.5, marginBottom: 3 },
    bulletRow: { flexDirection: 'row', marginBottom: 2.5, paddingRight: 6 },
    bulletDot: { width: 9, color: accent },
    bulletText: { flex: 1 },
    entry: { marginBottom: 9 },
    skillRow: { marginBottom: 3 },
    skillLabel: { fontFamily: font.bold, color: '#0f172a' },
  })
}

function Bullets({
  items,
  styles,
}: {
  items: string[]
  styles: ReturnType<typeof buildStyles>
}) {
  return (
    <>
      {items
        .filter((item) => item.trim())
        .map((item, index) => (
          <View key={index} style={styles.bulletRow}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>{item}</Text>
          </View>
        ))}
    </>
  )
}

function ResumeDocument({
  data,
  accent,
  family,
  title,
}: {
  data: ResumeData
  accent: string
  family: string
  title: string
}) {
  const styles = buildStyles(accent, family)

  const contact = [
    data.basics.email,
    data.basics.phone,
    data.basics.location,
    data.basics.website,
    data.basics.linkedin,
  ]
    .filter(Boolean)
    .join('  ·  ')

  const sections: Record<string, React.ReactNode> = {
    summary: data.basics.summary ? (
      <View key="summary">
        <Text style={styles.sectionTitle}>PROFILE</Text>
        <View style={styles.divider} />
        <Text>{data.basics.summary}</Text>
      </View>
    ) : null,

    experience: data.experience.length ? (
      <View key="experience">
        <Text style={styles.sectionTitle}>EXPERIENCE</Text>
        <View style={styles.divider} />
        {data.experience.map((job) => (
          <View key={job.id} style={styles.entry} wrap={false}>
            <View style={styles.row}>
              <Text style={styles.jobRole}>{job.role}</Text>
              <Text style={styles.jobMeta}>
                {dateRange(job.startDate, job.endDate, job.current)}
              </Text>
            </View>
            <Text style={styles.org}>
              {[job.company, job.location].filter(Boolean).join(' · ')}
            </Text>
            <Bullets items={job.bullets} styles={styles} />
          </View>
        ))}
      </View>
    ) : null,

    skills: data.skills.length ? (
      <View key="skills">
        <Text style={styles.sectionTitle}>SKILLS</Text>
        <View style={styles.divider} />
        {data.skills.map((group) => (
          <View key={group.id} style={styles.skillRow}>
            <Text>
              {group.category ? (
                <Text style={styles.skillLabel}>{group.category}: </Text>
              ) : null}
              {group.items.join(', ')}
            </Text>
          </View>
        ))}
      </View>
    ) : null,

    education: data.education.length ? (
      <View key="education">
        <Text style={styles.sectionTitle}>EDUCATION</Text>
        <View style={styles.divider} />
        {data.education.map((edu) => (
          <View key={edu.id} style={styles.entry} wrap={false}>
            <View style={styles.row}>
              <Text style={styles.jobRole}>
                {[edu.degree, edu.field].filter(Boolean).join(', ') ||
                  edu.institution}
              </Text>
              <Text style={styles.jobMeta}>
                {dateRange(edu.startDate, edu.endDate, false)}
              </Text>
            </View>
            <Text style={styles.org}>
              {[edu.institution, edu.score].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ))}
      </View>
    ) : null,

    projects: data.projects.length ? (
      <View key="projects">
        <Text style={styles.sectionTitle}>PROJECTS</Text>
        <View style={styles.divider} />
        {data.projects.map((project) => (
          <View key={project.id} style={styles.entry} wrap={false}>
            <Text style={styles.jobRole}>{project.name}</Text>
            <Text>{project.description}</Text>
            {project.tech.length > 0 && (
              <Text style={styles.org}>{project.tech.join(' · ')}</Text>
            )}
          </View>
        ))}
      </View>
    ) : null,

    certifications: data.certifications.length ? (
      <View key="certifications">
        <Text style={styles.sectionTitle}>CERTIFICATIONS</Text>
        <View style={styles.divider} />
        {data.certifications.map((cert) => (
          <View key={cert.id} style={styles.row}>
            <Text style={{ marginBottom: 3 }}>{cert.name}</Text>
            <Text style={styles.jobMeta}>
              {[cert.issuer, cert.date].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ))}
      </View>
    ) : null,
  }

  return (
    <Document title={title} author={data.basics.fullName || title}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{data.basics.fullName || 'Your Name'}</Text>
        {data.basics.headline ? (
          <Text style={styles.headline}>{data.basics.headline}</Text>
        ) : null}
        {contact ? <Text style={styles.contact}>{contact}</Text> : null}
        <View style={styles.rule} />

        {data.sectionOrder.map((key) => sections[key] ?? null)}
      </Page>
    </Document>
  )
}

export async function renderResumePdf(options: {
  data: ResumeData
  accent: string
  family: string
  title: string
}): Promise<Buffer> {
  return renderToBuffer(
    <ResumeDocument
      data={options.data}
      accent={options.accent}
      family={options.family}
      title={options.title}
    />,
  )
}
