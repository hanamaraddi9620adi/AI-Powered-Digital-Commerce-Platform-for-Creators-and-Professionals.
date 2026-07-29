import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight, Mail, MapPin } from 'lucide-react'
import { db } from '@/lib/db'
import { parsePortfolioData, themeAccent } from '@/lib/portfolio/schema'
import { BRAND } from '@/lib/brand'

type Props = { params: Promise<{ subdomain: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdomain } = await params
  const site = await db.portfolioSite.findFirst({
    where: { subdomain, isPublished: true },
    select: { data: true },
  })

  if (!site) return { title: 'Not found' }

  const data = parsePortfolioData(site.data)

  return {
    title: `${data.displayName || subdomain}${data.headline ? ` — ${data.headline}` : ''}`,
    description: data.bio.slice(0, 155) || undefined,
    // A personal site should not inherit the marketing site's social card.
    openGraph: { title: data.displayName || subdomain, description: data.bio.slice(0, 155) },
  }
}

/**
 * Public portfolio.
 *
 * Path-based (`/p/name`) rather than a real subdomain: wildcard DNS and a
 * wildcard TLS certificate have to exist before `name.example.com` can resolve,
 * and neither is in place on a fresh deployment. The stored value is validated
 * as a DNS label, so switching to true subdomains later is a routing change
 * rather than a data migration.
 */
export default async function PublicPortfolioPage({ params }: Props) {
  const { subdomain } = await params

  const site = await db.portfolioSite.findFirst({
    where: { subdomain, isPublished: true },
  })

  if (!site) notFound()

  const data = parsePortfolioData(site.data)
  const accent = themeAccent(site.theme)

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-2xl px-5 py-20">
        <header>
          {data.availability && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{ backgroundColor: `${accent}14`, color: accent }}
            >
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: accent }}
              />
              {data.availability}
            </span>
          )}

          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-ink-900">
            {data.displayName || subdomain}
          </h1>

          {data.headline && (
            <p className="mt-2 text-lg" style={{ color: accent }}>
              {data.headline}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-4 text-sm text-ink-500">
            {data.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" />
                {data.location}
              </span>
            )}
            {data.email && (
              <a
                href={`mailto:${data.email}`}
                className="inline-flex items-center gap-1.5 hover:text-ink-900"
              >
                <Mail className="size-4" />
                {data.email}
              </a>
            )}
          </div>
        </header>

        {data.bio && (
          <p className="mt-9 text-[17px] leading-relaxed text-ink-700">
            {data.bio}
          </p>
        )}

        {data.links.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2.5">
            {data.links
              .filter((link) => link.url)
              .map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 transition-colors hover:border-ink-300 hover:bg-ink-50"
                >
                  {link.label || 'Link'}
                  <ArrowUpRight className="size-3.5" />
                </a>
              ))}
          </div>
        )}

        {data.skills.length > 0 && (
          <section className="mt-14">
            <h2 className="text-sm font-semibold tracking-wide text-ink-400 uppercase">
              Skills
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md bg-ink-100 px-2.5 py-1 text-sm text-ink-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        {data.projects.length > 0 && (
          <section className="mt-14">
            <h2 className="text-sm font-semibold tracking-wide text-ink-400 uppercase">
              Projects
            </h2>
            <div className="mt-5 space-y-7">
              {data.projects.map((project) => (
                <article key={project.id}>
                  <h3 className="font-semibold text-ink-900">
                    {project.url ? (
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1.5 hover:underline"
                        style={{ textDecorationColor: accent }}
                      >
                        {project.name}
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    ) : (
                      project.name
                    )}
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-ink-600">
                    {project.description}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        <footer className="mt-20 border-t border-ink-100 pt-6">
          <Link
            href="/"
            className="text-sm text-ink-400 transition-colors hover:text-ink-700"
          >
            Built with {BRAND.name}
          </Link>
        </footer>
      </main>
    </div>
  )
}
