import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { Lock, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RESUME_TEMPLATES } from '@/lib/resume/templates'
import { getAccess } from '@/lib/entitlements'

export const metadata: Metadata = {
  title: 'Resume templates',
  description:
    'Eight ATS-tested resume templates, shown in full at real size before you pay.',
}

export default async function TemplatesPage() {
  const access = await getAccess()

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-10">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-balance text-ink-900 sm:text-5xl">
            Every template, shown in full
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-600">
            Rendered at real size with real content — no cropped thumbnails, no
            guessing. These previews use a sample profile so you can judge the
            layout honestly before you commit.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ink-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-brand-600" />
            Exports as a real text-layer PDF, readable by ATS parsers
          </span>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {RESUME_TEMPLATES.map((template) => {
            const unlocked = access.tier >= template.minTier

            return (
              <article
                key={template.id}
                className="group flex flex-col rounded-card border border-ink-200 bg-white p-4 shadow-subtle transition-all hover:-translate-y-0.5 hover:shadow-raised"
              >
                <div className="preview-canvas relative overflow-hidden rounded-lg ring-1 ring-ink-200">
                  <Image
                    src={`/api/preview/resume?template=${template.id}&w=560`}
                    alt={`${template.name} resume template, sample preview`}
                    width={560}
                    height={792}
                    unoptimized
                    className="locked-asset w-full"
                  />

                  {!unlocked && (
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-ink-950/85 to-transparent px-3 pt-10 pb-3 text-xs font-medium text-white">
                      <Lock className="size-3.5" />
                      Unlocks with{' '}
                      {template.minTier === 1
                        ? 'any plan'
                        : template.minTier === 2
                          ? 'Pro'
                          : 'Elite'}
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col px-1 pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-semibold text-ink-900">{template.name}</h2>
                    {template.badge && (
                      <Badge variant="brand">{template.badge}</Badge>
                    )}
                  </div>

                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-600">
                    {template.description}
                  </p>

                  <p className="mt-3 text-xs text-ink-400">
                    Best for {template.bestFor.toLowerCase()}
                  </p>

                  <div className="mt-4">
                    {unlocked ? (
                      <Button asChild size="sm" className="w-full">
                        <Link href={`/dashboard/resumes/new?template=${template.id}`}>
                          Use this template
                        </Link>
                      </Button>
                    ) : (
                      <Button asChild size="sm" variant="secondary" className="w-full">
                        <Link href="/pricing">Unlock this template</Link>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="border-t border-ink-200 bg-white py-20">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-ink-900">
            Why the editor is behind a plan
          </h2>
          <p className="mt-4 leading-relaxed text-ink-600">
            We show you the full output rather than a teaser, because you should
            be able to judge the product before paying. What we do not do is let
            the builder be used for free and screenshotted — that is how tools
            like this stop being worth maintaining. Any plan opens the editor,
            and the cheapest one costs less than a coffee.
          </p>
          <Button asChild className="mt-7">
            <Link href="/pricing">See plans</Link>
          </Button>
        </div>
      </section>
    </>
  )
}
