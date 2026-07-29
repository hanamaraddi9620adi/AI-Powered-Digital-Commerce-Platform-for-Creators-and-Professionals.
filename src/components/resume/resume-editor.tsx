'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Download,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Label, Select, Textarea } from '@/components/ui/field'
import { updateResume } from '@/app/dashboard/resumes/actions'
import { scoreBand, scoreResume } from '@/lib/resume/ats'
import { newId, type ResumeData } from '@/lib/resume/schema'
import {
  ACCENT_PRESETS,
  FONT_OPTIONS,
  RESUME_TEMPLATES,
} from '@/lib/resume/templates'
import { cn } from '@/lib/utils'

type Meta = {
  title: string
  templateId: string
  accentColor: string
  fontFamily: string
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

const AUTOSAVE_MS = 1200

export function ResumeEditor({
  resumeId,
  initialMeta,
  initialData,
  availableTier,
  canExport,
  exportsRemaining,
}: {
  resumeId: string
  initialMeta: Meta
  initialData: ResumeData
  availableTier: number
  canExport: boolean
  exportsRemaining: number
}) {
  const [meta, setMeta] = useState<Meta>(initialMeta)
  const [data, setData] = useState<ResumeData>(initialData)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [tab, setTab] = useState<'content' | 'design' | 'ats'>('content')
  const [previewVersion, setPreviewVersion] = useState(0)
  const [exporting, setExporting] = useState(false)

  // Skips the autosave that would otherwise fire from the initial mount.
  const dirty = useRef(false)

  const report = useMemo(() => scoreResume(data), [data])
  const band = scoreBand(report.score)

  const patch = useCallback((updater: (draft: ResumeData) => ResumeData) => {
    dirty.current = true
    setData((current) => updater(structuredClone(current)))
  }, [])

  const patchMeta = useCallback((changes: Partial<Meta>) => {
    dirty.current = true
    setMeta((current) => ({ ...current, ...changes }))
  }, [])

  // Debounced autosave. Everything is validated again on the server; this is
  // purely about not losing work.
  useEffect(() => {
    if (!dirty.current) return

    setSaveState('saving')
    const timer = setTimeout(async () => {
      const result = await updateResume({ id: resumeId, ...meta, data })

      if (result.ok) {
        setSaveState('saved')
        setSaveError(null)
        // Bump the preview only after a successful save, so the image always
        // reflects what is actually stored.
        setPreviewVersion((v) => v + 1)
      } else {
        setSaveState('error')
        setSaveError(result.error ?? 'Could not save.')
      }
    }, AUTOSAVE_MS)

    return () => clearTimeout(timer)
  }, [resumeId, meta, data])

  async function exportPdf() {
    setExporting(true)
    try {
      const response = await fetch(`/api/resume/${resumeId}/export`, {
        method: 'POST',
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        setSaveError(body.error ?? 'Export failed.')
        return
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${meta.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_460px]">
      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={meta.title}
            onChange={(event) => patchMeta({ title: event.target.value })}
            aria-label="Resume title"
            className="h-11 max-w-xs text-base font-medium"
          />

          <SaveIndicator state={saveState} />

          <div className="ml-auto flex items-center gap-2">
            {canExport ? (
              <Button onClick={exportPdf} disabled={exporting}>
                {exporting ? <Loader2 className="animate-spin" /> : <Download />}
                Export PDF
              </Button>
            ) : (
              <Badge variant="warning" size="md">
                Export limit reached
              </Badge>
            )}
          </div>
        </div>

        {saveError && (
          <div
            role="alert"
            className="flex gap-2.5 rounded-lg bg-danger-50 p-3 text-sm text-danger-500 ring-1 ring-danger-500/20"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {saveError}
          </div>
        )}

        <div
          role="tablist"
          className="inline-flex rounded-xl bg-ink-100 p-1"
        >
          {(
            [
              ['content', 'Content'],
              ['design', 'Design'],
              ['ats', `ATS score · ${report.score}`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                tab === value
                  ? 'bg-white text-ink-900 shadow-subtle'
                  : 'text-ink-500 hover:text-ink-800',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'content' && <ContentTab data={data} patch={patch} />}

        {tab === 'design' && (
          <DesignTab
            meta={meta}
            patchMeta={patchMeta}
            availableTier={availableTier}
          />
        )}

        {tab === 'ats' && (
          <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  'grid size-16 place-items-center rounded-full text-xl font-semibold',
                  band.tone === 'success' && 'bg-success-50 text-success-500',
                  band.tone === 'warning' && 'bg-warning-50 text-warning-500',
                  band.tone === 'danger' && 'bg-danger-50 text-danger-500',
                )}
              >
                {report.score}
              </div>
              <div>
                <p className="font-semibold text-ink-900">{band.label}</p>
                <p className="text-sm text-ink-500">
                  {report.passedCount} of {report.checks.length} checks passing
                </p>
              </div>
            </div>

            <ul className="mt-6 space-y-3">
              {report.checks.map((check) => (
                <li key={check.id} className="flex gap-3">
                  <span
                    className={cn(
                      'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full',
                      check.passed
                        ? 'bg-success-50 text-success-500'
                        : 'bg-ink-100 text-ink-400',
                    )}
                  >
                    {check.passed ? (
                      <Check className="size-3" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-current" />
                    )}
                  </span>
                  <div>
                    <p
                      className={cn(
                        'text-sm font-medium',
                        check.passed ? 'text-ink-500' : 'text-ink-900',
                      )}
                    >
                      {check.label}
                    </p>
                    {!check.passed && (
                      <p className="mt-0.5 text-sm text-ink-500">{check.hint}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="xl:sticky xl:top-24 xl:self-start">
        <div className="rounded-card border border-ink-200 bg-white p-3 shadow-subtle">
          <div className="preview-canvas overflow-hidden rounded-lg ring-1 ring-ink-200">
            {/* Rendered by the same gated endpoint as everywhere else. */}
            <img
              key={previewVersion}
              src={`/api/preview/resume?resumeId=${resumeId}&w=800&v=${previewVersion}`}
              alt="Live preview of your resume"
              className="w-full"
            />
          </div>
          <p className="px-1 pt-3 text-xs text-ink-400">
            Preview updates a moment after you stop typing.
            {exportsRemaining >= 0 &&
              ` ${exportsRemaining} export${exportsRemaining === 1 ? '' : 's'} left this month.`}
          </p>
        </div>
      </aside>
    </div>
  )
}

function SaveIndicator({ state }: { state: SaveState }) {
  if (state === 'idle') return null

  const config = {
    saving: { icon: Loader2, text: 'Saving…', className: 'text-ink-400 animate-spin' },
    saved: { icon: Cloud, text: 'Saved', className: 'text-success-500' },
    error: { icon: AlertCircle, text: 'Not saved', className: 'text-danger-500' },
  }[state]

  const Icon = config.icon

  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink-500">
      <Icon className={cn('size-3.5', config.className)} />
      {config.text}
    </span>
  )
}

// ---------------------------------------------------------------------------

function Section({
  title,
  description,
  children,
  onAdd,
  addLabel,
}: {
  title: string
  description?: string
  children: React.ReactNode
  onAdd?: () => void
  addLabel?: string
}) {
  return (
    <section className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-ink-900">{title}</h2>
          {description && (
            <p className="mt-1 text-sm text-ink-500">{description}</p>
          )}
        </div>
        {onAdd && (
          <Button size="sm" variant="secondary" onClick={onAdd}>
            <Plus />
            {addLabel ?? 'Add'}
          </Button>
        )}
      </div>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

function RepeatableItem({
  children,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  children: React.ReactNode
  onRemove: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  canMoveUp: boolean
  canMoveDown: boolean
}) {
  return (
    <div className="rounded-lg border border-ink-200 bg-ink-50/60 p-4">
      <div className="mb-3 flex justify-end gap-1">
        <button
          onClick={onMoveUp}
          disabled={!canMoveUp}
          aria-label="Move up"
          className="grid size-7 place-items-center rounded-md text-ink-500 hover:bg-ink-200 disabled:opacity-30"
        >
          <ChevronUp className="size-4" />
        </button>
        <button
          onClick={onMoveDown}
          disabled={!canMoveDown}
          aria-label="Move down"
          className="grid size-7 place-items-center rounded-md text-ink-500 hover:bg-ink-200 disabled:opacity-30"
        >
          <ChevronDown className="size-4" />
        </button>
        <button
          onClick={onRemove}
          aria-label="Remove"
          className="grid size-7 place-items-center rounded-md text-danger-500 hover:bg-danger-50"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function move<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

function ContentTab({
  data,
  patch,
}: {
  data: ResumeData
  patch: (updater: (draft: ResumeData) => ResumeData) => void
}) {
  return (
    <div className="space-y-5">
      <Section title="Basics" description="How employers reach you.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              value={data.basics.fullName}
              onChange={(e) =>
                patch((d) => {
                  d.basics.fullName = e.target.value
                  return d
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="headline">Target job title</Label>
            <Input
              id="headline"
              placeholder="Senior Product Engineer"
              value={data.basics.headline}
              onChange={(e) =>
                patch((d) => {
                  d.basics.headline = e.target.value
                  return d
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={data.basics.email}
              onChange={(e) =>
                patch((d) => {
                  d.basics.email = e.target.value
                  return d
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              value={data.basics.phone}
              onChange={(e) =>
                patch((d) => {
                  d.basics.phone = e.target.value
                  return d
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              placeholder="Bengaluru, India"
              value={data.basics.location}
              onChange={(e) =>
                patch((d) => {
                  d.basics.location = e.target.value
                  return d
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="website">Website or LinkedIn</Label>
            <Input
              id="website"
              value={data.basics.website}
              onChange={(e) =>
                patch((d) => {
                  d.basics.website = e.target.value
                  return d
                })
              }
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="summary">Professional summary</Label>
          <Textarea
            id="summary"
            rows={4}
            placeholder="Three or four sentences on what you do and the results you have produced."
            value={data.basics.summary}
            onChange={(e) =>
              patch((d) => {
                d.basics.summary = e.target.value
                return d
              })
            }
          />
        </div>
      </Section>

      <Section
        title="Experience"
        description="Most recent first. Lead each bullet with an outcome."
        addLabel="Add role"
        onAdd={() =>
          patch((d) => {
            d.experience.unshift({
              id: newId(),
              company: '',
              role: '',
              location: '',
              startDate: '',
              endDate: '',
              current: false,
              bullets: [''],
            })
            return d
          })
        }
      >
        {data.experience.length === 0 && (
          <p className="text-sm text-ink-400">No roles added yet.</p>
        )}

        {data.experience.map((job, index) => (
          <RepeatableItem
            key={job.id}
            canMoveUp={index > 0}
            canMoveDown={index < data.experience.length - 1}
            onMoveUp={() =>
              patch((d) => {
                d.experience = move(d.experience, index, index - 1)
                return d
              })
            }
            onMoveDown={() =>
              patch((d) => {
                d.experience = move(d.experience, index, index + 1)
                return d
              })
            }
            onRemove={() =>
              patch((d) => {
                d.experience.splice(index, 1)
                return d
              })
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Job title"
                value={job.role}
                onChange={(e) =>
                  patch((d) => {
                    d.experience[index]!.role = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Company"
                value={job.company}
                onChange={(e) =>
                  patch((d) => {
                    d.experience[index]!.company = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Location"
                value={job.location}
                onChange={(e) =>
                  patch((d) => {
                    d.experience[index]!.location = e.target.value
                    return d
                  })
                }
              />
              <div className="flex gap-2">
                <Input
                  placeholder="Mar 2022"
                  value={job.startDate}
                  onChange={(e) =>
                    patch((d) => {
                      d.experience[index]!.startDate = e.target.value
                      return d
                    })
                  }
                />
                <Input
                  placeholder={job.current ? 'Present' : 'Feb 2024'}
                  disabled={job.current}
                  value={job.endDate}
                  onChange={(e) =>
                    patch((d) => {
                      d.experience[index]!.endDate = e.target.value
                      return d
                    })
                  }
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-ink-600">
              <input
                type="checkbox"
                checked={job.current}
                onChange={(e) =>
                  patch((d) => {
                    d.experience[index]!.current = e.target.checked
                    return d
                  })
                }
                className="size-4 rounded border-ink-300"
              />
              I currently work here
            </label>

            <div className="space-y-2">
              <Label>Achievements</Label>
              {job.bullets.map((bullet, bulletIndex) => (
                <div key={bulletIndex} className="flex gap-2">
                  <Textarea
                    rows={2}
                    placeholder="Cut checkout failures by 38% across 4M monthly transactions."
                    value={bullet}
                    onChange={(e) =>
                      patch((d) => {
                        d.experience[index]!.bullets[bulletIndex] = e.target.value
                        return d
                      })
                    }
                  />
                  <button
                    aria-label="Remove bullet"
                    onClick={() =>
                      patch((d) => {
                        d.experience[index]!.bullets.splice(bulletIndex, 1)
                        return d
                      })
                    }
                    className="mt-1 grid size-8 shrink-0 place-items-center self-start rounded-md text-ink-400 hover:bg-danger-50 hover:text-danger-500"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  patch((d) => {
                    d.experience[index]!.bullets.push('')
                    return d
                  })
                }
              >
                <Plus />
                Add achievement
              </Button>
            </div>
          </RepeatableItem>
        ))}
      </Section>

      <Section
        title="Education"
        addLabel="Add education"
        onAdd={() =>
          patch((d) => {
            d.education.push({
              id: newId(),
              institution: '',
              degree: '',
              field: '',
              startDate: '',
              endDate: '',
              score: '',
            })
            return d
          })
        }
      >
        {data.education.map((edu, index) => (
          <RepeatableItem
            key={edu.id}
            canMoveUp={index > 0}
            canMoveDown={index < data.education.length - 1}
            onMoveUp={() =>
              patch((d) => {
                d.education = move(d.education, index, index - 1)
                return d
              })
            }
            onMoveDown={() =>
              patch((d) => {
                d.education = move(d.education, index, index + 1)
                return d
              })
            }
            onRemove={() =>
              patch((d) => {
                d.education.splice(index, 1)
                return d
              })
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Institution"
                value={edu.institution}
                onChange={(e) =>
                  patch((d) => {
                    d.education[index]!.institution = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Degree (B.E.)"
                value={edu.degree}
                onChange={(e) =>
                  patch((d) => {
                    d.education[index]!.degree = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Field (Computer Science)"
                value={edu.field}
                onChange={(e) =>
                  patch((d) => {
                    d.education[index]!.field = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Score (8.7 CGPA)"
                value={edu.score}
                onChange={(e) =>
                  patch((d) => {
                    d.education[index]!.score = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Start (2015)"
                value={edu.startDate}
                onChange={(e) =>
                  patch((d) => {
                    d.education[index]!.startDate = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="End (2019)"
                value={edu.endDate}
                onChange={(e) =>
                  patch((d) => {
                    d.education[index]!.endDate = e.target.value
                    return d
                  })
                }
              />
            </div>
          </RepeatableItem>
        ))}
      </Section>

      <Section
        title="Skills"
        description="Group by category. This is what keyword matching reads."
        addLabel="Add group"
        onAdd={() =>
          patch((d) => {
            d.skills.push({ id: newId(), category: '', items: [] })
            return d
          })
        }
      >
        {data.skills.map((group, index) => (
          <RepeatableItem
            key={group.id}
            canMoveUp={index > 0}
            canMoveDown={index < data.skills.length - 1}
            onMoveUp={() =>
              patch((d) => {
                d.skills = move(d.skills, index, index - 1)
                return d
              })
            }
            onMoveDown={() =>
              patch((d) => {
                d.skills = move(d.skills, index, index + 1)
                return d
              })
            }
            onRemove={() =>
              patch((d) => {
                d.skills.splice(index, 1)
                return d
              })
            }
          >
            <Input
              placeholder="Category (Languages)"
              value={group.category}
              onChange={(e) =>
                patch((d) => {
                  d.skills[index]!.category = e.target.value
                  return d
                })
              }
            />
            <Input
              placeholder="Comma separated: TypeScript, Python, Go"
              value={group.items.join(', ')}
              onChange={(e) =>
                patch((d) => {
                  d.skills[index]!.items = e.target.value
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean)
                  return d
                })
              }
            />
          </RepeatableItem>
        ))}
      </Section>

      <Section
        title="Projects"
        addLabel="Add project"
        onAdd={() =>
          patch((d) => {
            d.projects.push({
              id: newId(),
              name: '',
              description: '',
              link: '',
              tech: [],
            })
            return d
          })
        }
      >
        {data.projects.map((project, index) => (
          <RepeatableItem
            key={project.id}
            canMoveUp={index > 0}
            canMoveDown={index < data.projects.length - 1}
            onMoveUp={() =>
              patch((d) => {
                d.projects = move(d.projects, index, index - 1)
                return d
              })
            }
            onMoveDown={() =>
              patch((d) => {
                d.projects = move(d.projects, index, index + 1)
                return d
              })
            }
            onRemove={() =>
              patch((d) => {
                d.projects.splice(index, 1)
                return d
              })
            }
          >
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
              placeholder="What it does and what it achieved."
              value={project.description}
              onChange={(e) =>
                patch((d) => {
                  d.projects[index]!.description = e.target.value
                  return d
                })
              }
            />
            <Input
              placeholder="Comma separated tech: Go, PostgreSQL"
              value={project.tech.join(', ')}
              onChange={(e) =>
                patch((d) => {
                  d.projects[index]!.tech = e.target.value
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean)
                  return d
                })
              }
            />
          </RepeatableItem>
        ))}
      </Section>

      <Section
        title="Certifications"
        addLabel="Add certification"
        onAdd={() =>
          patch((d) => {
            d.certifications.push({
              id: newId(),
              name: '',
              issuer: '',
              date: '',
              link: '',
            })
            return d
          })
        }
      >
        {data.certifications.map((cert, index) => (
          <RepeatableItem
            key={cert.id}
            canMoveUp={index > 0}
            canMoveDown={index < data.certifications.length - 1}
            onMoveUp={() =>
              patch((d) => {
                d.certifications = move(d.certifications, index, index - 1)
                return d
              })
            }
            onMoveDown={() =>
              patch((d) => {
                d.certifications = move(d.certifications, index, index + 1)
                return d
              })
            }
            onRemove={() =>
              patch((d) => {
                d.certifications.splice(index, 1)
                return d
              })
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Certification name"
                value={cert.name}
                onChange={(e) =>
                  patch((d) => {
                    d.certifications[index]!.name = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Issuer"
                value={cert.issuer}
                onChange={(e) =>
                  patch((d) => {
                    d.certifications[index]!.issuer = e.target.value
                    return d
                  })
                }
              />
              <Input
                placeholder="Year"
                value={cert.date}
                onChange={(e) =>
                  patch((d) => {
                    d.certifications[index]!.date = e.target.value
                    return d
                  })
                }
              />
            </div>
          </RepeatableItem>
        ))}
      </Section>
    </div>
  )
}

function DesignTab({
  meta,
  patchMeta,
  availableTier,
}: {
  meta: Meta
  patchMeta: (changes: Partial<Meta>) => void
  availableTier: number
}) {
  return (
    <div className="space-y-5">
      <Section title="Template" description="Switch freely — your content stays.">
        <div className="grid gap-3 sm:grid-cols-2">
          {RESUME_TEMPLATES.map((template) => {
            const locked = template.minTier > availableTier
            return (
              <button
                key={template.id}
                disabled={locked}
                onClick={() => patchMeta({ templateId: template.id })}
                className={cn(
                  'rounded-lg border p-4 text-left transition-all',
                  meta.templateId === template.id
                    ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-600/20'
                    : 'border-ink-200 bg-white hover:border-ink-300',
                  locked && 'cursor-not-allowed opacity-55',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ink-900">
                    {template.name}
                  </span>
                  {locked && <Badge variant="neutral">{template.badge}</Badge>}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-500">
                  {template.bestFor}
                </p>
              </button>
            )
          })}
        </div>
      </Section>

      <Section title="Accent colour">
        <div className="flex flex-wrap gap-2.5">
          {ACCENT_PRESETS.map((colour) => (
            <button
              key={colour}
              aria-label={`Accent ${colour}`}
              onClick={() => patchMeta({ accentColor: colour })}
              style={{ backgroundColor: colour }}
              className={cn(
                'size-9 rounded-full transition-transform',
                meta.accentColor === colour
                  ? 'ring-2 ring-ink-900 ring-offset-2'
                  : 'hover:scale-110',
              )}
            />
          ))}
        </div>
      </Section>

      <Section title="Typeface">
        <Select
          value={meta.fontFamily}
          onChange={(event) => patchMeta({ fontFamily: event.target.value })}
          className="max-w-xs"
        >
          {FONT_OPTIONS.map((font) => (
            <option key={font.id} value={font.id}>
              {font.name}
            </option>
          ))}
        </Select>
      </Section>
    </div>
  )
}
