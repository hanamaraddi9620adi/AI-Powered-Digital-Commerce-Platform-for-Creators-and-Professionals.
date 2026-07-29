'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { AlertCircle, Check, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, Input, Label, Select, Textarea } from '@/components/ui/field'
import { savePortfolio } from '@/app/dashboard/portfolio/actions'
import {
  PORTFOLIO_THEMES,
  type PortfolioData,
} from '@/lib/portfolio/schema'
import { newId } from '@/lib/resume/schema'

export function PortfolioEditor({
  siteId,
  initialSubdomain,
  initialTheme,
  initialPublished,
  initialData,
}: {
  siteId?: string
  initialSubdomain: string
  initialTheme: string
  initialPublished: boolean
  initialData: PortfolioData
}) {
  const [subdomain, setSubdomain] = useState(initialSubdomain)
  const [theme, setTheme] = useState(initialTheme)
  const [published, setPublished] = useState(initialPublished)
  const [data, setData] = useState<PortfolioData>(initialData)
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  function patch(updater: (draft: PortfolioData) => PortfolioData) {
    setData((current) => updater(structuredClone(current)))
  }

  function save(publish: boolean) {
    startTransition(async () => {
      const response = await savePortfolio({
        id: siteId,
        subdomain,
        theme,
        isPublished: publish,
        data,
      })

      setResult({
        ok: response.ok,
        text: response.message ?? response.error ?? 'Something went wrong.',
      })

      if (response.ok) setPublished(publish)
    })
  }

  return (
    <div className="space-y-5">
      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <h2 className="font-semibold text-ink-900">Address</h2>
        <div className="mt-4 space-y-4">
          <Field
            label="Your site address"
            htmlFor="subdomain"
            hint="Letters, numbers and hyphens. This becomes your public link."
          >
            <div className="flex items-center gap-2">
              <span className="text-sm text-ink-400">/p/</span>
              <Input
                id="subdomain"
                value={subdomain}
                onChange={(e) => setSubdomain(e.target.value.toLowerCase())}
                placeholder="ananya"
              />
            </div>
          </Field>

          <div className="space-y-1.5">
            <Label htmlFor="theme">Theme</Label>
            <Select
              id="theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="max-w-xs"
            >
              {PORTFOLIO_THEMES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </Select>
          </div>

          {published && subdomain && (
            <Link
              href={`/p/${subdomain}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline underline-offset-4"
            >
              <ExternalLink className="size-4" />
              View your live site
            </Link>
          )}
        </div>
      </section>

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <h2 className="font-semibold text-ink-900">About you</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Display name" htmlFor="displayName">
            <Input
              id="displayName"
              value={data.displayName}
              onChange={(e) =>
                patch((d) => {
                  d.displayName = e.target.value
                  return d
                })
              }
            />
          </Field>
          <Field label="Headline" htmlFor="headline">
            <Input
              id="headline"
              placeholder="Product engineer"
              value={data.headline}
              onChange={(e) =>
                patch((d) => {
                  d.headline = e.target.value
                  return d
                })
              }
            />
          </Field>
          <Field label="Location" htmlFor="pLocation">
            <Input
              id="pLocation"
              value={data.location}
              onChange={(e) =>
                patch((d) => {
                  d.location = e.target.value
                  return d
                })
              }
            />
          </Field>
          <Field label="Contact email" htmlFor="pEmail">
            <Input
              id="pEmail"
              type="email"
              value={data.email}
              onChange={(e) =>
                patch((d) => {
                  d.email = e.target.value
                  return d
                })
              }
            />
          </Field>
          <Field
            label="Availability"
            htmlFor="availability"
            className="sm:col-span-2"
          >
            <Input
              id="availability"
              placeholder="Open to senior backend roles"
              value={data.availability}
              onChange={(e) =>
                patch((d) => {
                  d.availability = e.target.value
                  return d
                })
              }
            />
          </Field>
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            rows={4}
            value={data.bio}
            onChange={(e) =>
              patch((d) => {
                d.bio = e.target.value
                return d
              })
            }
          />
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="skills">Skills</Label>
          <Input
            id="skills"
            placeholder="Comma separated: TypeScript, Go, PostgreSQL"
            value={data.skills.join(', ')}
            onChange={(e) =>
              patch((d) => {
                d.skills = e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                return d
              })
            }
          />
        </div>
      </section>

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink-900">Links</h2>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              patch((d) => {
                d.links.push({ id: newId(), label: '', url: '' })
                return d
              })
            }
          >
            <Plus />
            Add link
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {data.links.map((link, index) => (
            <div key={link.id} className="flex gap-2">
              <Input
                placeholder="GitHub"
                value={link.label}
                onChange={(e) =>
                  patch((d) => {
                    d.links[index]!.label = e.target.value
                    return d
                  })
                }
                className="max-w-40"
              />
              <Input
                placeholder="https://github.com/you"
                value={link.url}
                onChange={(e) =>
                  patch((d) => {
                    d.links[index]!.url = e.target.value
                    return d
                  })
                }
              />
              <button
                aria-label="Remove link"
                onClick={() =>
                  patch((d) => {
                    d.links.splice(index, 1)
                    return d
                  })
                }
                className="grid size-10 shrink-0 place-items-center rounded-lg text-ink-400 hover:bg-danger-50 hover:text-danger-500"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {data.links.length === 0 && (
            <p className="text-sm text-ink-400">No links added yet.</p>
          )}
        </div>
      </section>

      <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink-900">Projects</h2>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              patch((d) => {
                d.projects.push({
                  id: newId(),
                  name: '',
                  description: '',
                  url: '',
                  tags: [],
                })
                return d
              })
            }
          >
            <Plus />
            Add project
          </Button>
        </div>

        <div className="mt-4 space-y-4">
          {data.projects.map((project, index) => (
            <div
              key={project.id}
              className="space-y-3 rounded-lg border border-ink-200 bg-ink-50/60 p-4"
            >
              <div className="flex justify-end">
                <button
                  aria-label="Remove project"
                  onClick={() =>
                    patch((d) => {
                      d.projects.splice(index, 1)
                      return d
                    })
                  }
                  className="grid size-7 place-items-center rounded-md text-danger-500 hover:bg-danger-50"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <Input
                placeholder="Project name"
                value={project.name}
                onChange={(e) =>
                  patch((d) => {
                    d.projects[index]!.name = e.target.value
                    return d
                  })
                }
              />
              <Textarea
                rows={2}
                placeholder="What it does and why it mattered."
                value={project.description}
                onChange={(e) =>
                  patch((d) => {
                    d.projects[index]!.description = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="https://…"
                value={project.url}
                onChange={(e) =>
                  patch((d) => {
                    d.projects[index]!.url = e.target.value
                    return d
                  })
                }
              />
            </div>
          ))}
          {data.projects.length === 0 && (
            <p className="text-sm text-ink-400">No projects added yet.</p>
          )}
        </div>
      </section>

      {result && (
        <div
          role="alert"
          className={
            result.ok
              ? 'flex gap-2.5 rounded-lg bg-success-50 p-3.5 text-sm text-success-500 ring-1 ring-success-500/20'
              : 'flex gap-2.5 rounded-lg bg-danger-50 p-3.5 text-sm text-danger-500 ring-1 ring-danger-500/20'
          }
        >
          {result.ok ? (
            <Check className="mt-0.5 size-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
          )}
          {result.text}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => save(true)} disabled={pending} size="lg">
          {pending && <Loader2 className="animate-spin" />}
          {published ? 'Update live site' : 'Publish site'}
        </Button>
        <Button
          onClick={() => save(false)}
          disabled={pending}
          variant="secondary"
          size="lg"
        >
          Save as draft
        </Button>
      </div>
    </div>
  )
}
