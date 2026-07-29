'use client'

import { useState } from 'react'
import { AlertCircle, Check, Copy, Loader2, Sparkles, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { cn } from '@/lib/utils'

type Result = {
  letter: string
  matchScore: number
  strengths: string[]
  gaps: string[]
  keywordsMissing: string[]
  creditsRemaining: number
}

export function CoverLetterStudio({
  resumes,
  creditCost,
  credits,
}: {
  resumes: { id: string; title: string }[]
  creditCost: number
  credits: number
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [copied, setCopied] = useState(false)

  const [form, setForm] = useState({
    resumeId: resumes[0]?.id ?? '',
    jobTitle: '',
    company: '',
    jobDescription: '',
    tone: 'Direct and professional',
  })

  async function generate(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)

    try {
      const response = await fetch('/api/ai/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error ?? 'Generation failed.')
        return
      }

      setResult(data)
    } catch {
      setError('Could not reach the server.')
    } finally {
      setBusy(false)
    }
  }

  const scoreTone =
    !result ? '' : result.matchScore >= 75 ? 'success' : result.matchScore >= 50 ? 'warning' : 'danger'

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        onSubmit={generate}
        className="space-y-4 rounded-card border border-ink-200 bg-white p-6 shadow-subtle"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink-900">The role</h2>
          <Badge variant="brand">
            {creditCost} credits · {credits} left
          </Badge>
        </div>

        <Field label="Use resume" htmlFor="resumeId">
          <Select
            id="resumeId"
            value={form.resumeId}
            onChange={(e) => setForm({ ...form, resumeId: e.target.value })}
            required
          >
            {resumes.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.title}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title" htmlFor="jobTitle">
            <Input
              id="jobTitle"
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              placeholder="Backend Engineer"
              required
            />
          </Field>

          <Field label="Company" htmlFor="company">
            <Input
              id="company"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="Razorfin"
              required
            />
          </Field>
        </div>

        <Field label="Tone" htmlFor="tone">
          <Select
            id="tone"
            value={form.tone}
            onChange={(e) => setForm({ ...form, tone: e.target.value })}
          >
            <option>Direct and professional</option>
            <option>Warm and personable</option>
            <option>Formal and traditional</option>
            <option>Confident and senior</option>
          </Select>
        </Field>

        <Field
          label="Job description"
          htmlFor="jobDescription"
          hint="Paste the whole posting. The more complete it is, the more accurate the match analysis."
        >
          <Textarea
            id="jobDescription"
            rows={11}
            value={form.jobDescription}
            onChange={(e) =>
              setForm({ ...form, jobDescription: e.target.value })
            }
            placeholder="Paste the full job description here…"
            required
          />
        </Field>

        {error && (
          <div
            role="alert"
            className="flex gap-2.5 rounded-lg bg-danger-50 p-3.5 text-sm text-danger-500 ring-1 ring-danger-500/20"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {busy ? 'Writing…' : 'Generate cover letter'}
        </Button>
      </form>

      <div className="space-y-5">
        {!result && !busy && (
          <div className="rounded-card border border-dashed border-ink-300 bg-white p-10 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-xl bg-ink-100 text-ink-400">
              <Sparkles className="size-5" />
            </span>
            <p className="mt-4 font-medium text-ink-900">
              Your letter appears here
            </p>
            <p className="mx-auto mt-1.5 max-w-xs text-sm text-ink-500">
              Along with an honest match score and the requirements you do not
              yet evidence.
            </p>
          </div>
        )}

        {result && (
          <>
            <div className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    'grid size-14 place-items-center rounded-full text-lg font-semibold',
                    scoreTone === 'success' && 'bg-success-50 text-success-500',
                    scoreTone === 'warning' && 'bg-warning-50 text-warning-500',
                    scoreTone === 'danger' && 'bg-danger-50 text-danger-500',
                  )}
                >
                  {result.matchScore}
                </div>
                <div>
                  <p className="font-semibold text-ink-900">Match score</p>
                  <p className="text-sm text-ink-500">
                    How well your resume evidences this posting
                  </p>
                </div>
              </div>

              {result.strengths.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm font-medium text-ink-900">
                    You clearly meet
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {result.strengths.map((item) => (
                      <li key={item} className="flex gap-2 text-sm text-ink-600">
                        <Check className="mt-0.5 size-4 shrink-0 text-success-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.gaps.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm font-medium text-ink-900">Gaps to address</p>
                  <ul className="mt-2 space-y-1.5">
                    {result.gaps.map((item) => (
                      <li key={item} className="flex gap-2 text-sm text-ink-600">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.keywordsMissing.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm font-medium text-ink-900">
                    Keywords missing from your resume
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.keywordsMissing.map((keyword) => (
                      <Badge key={keyword} variant="neutral">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-card border border-ink-200 bg-white p-6 shadow-subtle">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-ink-900">Your cover letter</h2>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await navigator.clipboard.writeText(result.letter)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  }}
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>

              <div className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-700">
                {result.letter}
              </div>

              <p className="mt-5 border-t border-ink-100 pt-4 text-xs text-ink-400">
                Read it before you send it. It only uses what is in your resume,
                but you are the one signing it.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
