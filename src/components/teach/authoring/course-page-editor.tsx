'use client'

import { PlusIcon, XIcon } from 'lucide-react'
import * as React from 'react'

import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { SaveState } from '@/components/lms/status-badge'
import { PageHeader, SplitLayout } from '@/components/shell/page'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { ImageAsset } from '@/lms/types'

type Audience = 'visitor' | 'enrolled'

/** 04 · Edit the course page, with a live learner-facing preview. */
export function CoursePageEditor({
  initial,
  instructorName,
  cover,
  nav,
}: {
  initial: { title: string; summary: string; outcomes: string[]; prerequisite: string }
  instructorName: string
  cover?: ImageAsset
  nav?: React.ReactNode
}) {
  const [title, setTitle] = React.useState(initial.title)
  const [summary, setSummary] = React.useState(initial.summary)
  const [outcomes, setOutcomes] = React.useState(initial.outcomes.length ? initial.outcomes : [''])
  const [prerequisite, setPrerequisite] = React.useState(initial.prerequisite)
  const [audience, setAudience] = React.useState<Audience>('visitor')
  const [savedAt, setSavedAt] = React.useState<string | null>(null)

  const dirty =
    title !== initial.title ||
    summary !== initial.summary ||
    prerequisite !== initial.prerequisite ||
    outcomes.join('\n') !== initial.outcomes.join('\n')

  return (
    <>
      <PageHeader
        title="Course page"
        status={savedAt && !dirty ? <SaveState>Draft saved</SaveState> : undefined}
        actions={
          <Button size="lg" onClick={() => setSavedAt(new Date().toISOString())}>
            Save draft
          </Button>
        }
      >
        {nav}
      </PageHeader>

      <SplitLayout
        main={
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="course-title">Course title</FieldLabel>
              <Input id="course-title" value={title} onChange={(event) => setTitle(event.target.value)} className="h-10" />
            </Field>
            <Field>
              <FieldLabel htmlFor="course-summary">Summary</FieldLabel>
              <Textarea
                id="course-summary"
                value={summary}
                rows={3}
                onChange={(event) => setSummary(event.target.value)}
              />
            </Field>
            <FieldSet>
              <FieldLegend variant="label">What learners will do</FieldLegend>
              <ul className="flex flex-col gap-2">
                {outcomes.map((outcome, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <Input
                      aria-label={`Outcome ${index + 1}`}
                      value={outcome}
                      onChange={(event) =>
                        setOutcomes((current) =>
                          current.map((value, position) => (position === index ? event.target.value : value)),
                        )
                      }
                      className="h-10"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove outcome ${index + 1}`}
                      disabled={outcomes.length === 1}
                      onClick={() => setOutcomes((current) => current.filter((_, position) => position !== index))}
                    >
                      <XIcon />
                    </Button>
                  </li>
                ))}
              </ul>
              <Button
                variant="ghost"
                className="w-fit text-muted-foreground"
                onClick={() => setOutcomes((current) => [...current, ''])}
              >
                <PlusIcon data-icon="inline-start" />
                Add outcome
              </Button>
            </FieldSet>
            <Field>
              <FieldLabel htmlFor="course-prerequisite">Prerequisite</FieldLabel>
              <Input
                id="course-prerequisite"
                value={prerequisite}
                onChange={(event) => setPrerequisite(event.target.value)}
                className="h-10"
              />
            </Field>
          </FieldGroup>
        }
        aside={
          <section aria-labelledby="preview-title" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="preview-title" className="text-sm font-medium text-muted-foreground">
                Course page preview
              </h2>
              <ToggleGroup
                aria-label="Preview as"
                variant="outline"
                size="sm"
                spacing={0}
                value={[audience]}
                onValueChange={(value: string[]) => value[0] && setAudience(value[0] as Audience)}
              >
                <ToggleGroupItem value="visitor">Visitor</ToggleGroupItem>
                <ToggleGroupItem value="enrolled">Enrolled</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div aria-live="polite" className="flex flex-col gap-4 rounded-lg border bg-card p-4">
              {cover ? (
                <Photo image={cover} ratio="21/9" sizes="(min-width: 1024px) 40vw, 100vw" />
              ) : (
                <PhotoPlaceholder ratio="16/9" label="No cover" />
              )}
              <div className="flex flex-col gap-1">
                <p className="text-2xl font-semibold tracking-tight">{title || 'Untitled course'}</p>
                <p className="text-sm text-muted-foreground">With {instructorName}</p>
              </div>
              {summary && <p className="text-sm">{summary}</p>}
              {outcomes.some(Boolean) && (
                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                  {outcomes.filter(Boolean).map((outcome, index) => (
                    <li key={index}>{outcome}</li>
                  ))}
                </ul>
              )}
              {prerequisite && <p className="text-sm text-muted-foreground">{prerequisite}</p>}
              <div className="flex items-center gap-4 border-t pt-4">
                <Button variant="secondary" tabIndex={-1} aria-disabled className="pointer-events-none">
                  {audience === 'visitor' ? 'Join course' : 'Continue course'}
                </Button>
                <span className="text-sm underline underline-offset-4">View syllabus</span>
              </div>
            </div>
          </section>
        }
      />
    </>
  )
}
