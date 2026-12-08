'use client'

import { PlusIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'

import { SaveState } from '@/components/lms/status-badge'
import { PageHeader, SplitLayout } from '@/components/shell/page'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { plural } from '@/lms/format'
import type { RubricCriterion } from '@/lms/types'

type Option = { value: string; label: string }

function SelectField({
  id,
  label,
  items,
  value,
  onChange,
}: {
  id: string
  label: string
  items: Option[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={(next) => onChange(String(next))}>
        <SelectTrigger id={id} className="h-10 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/**
 * 07 · Define an assignment: instructions on the left, rubric on the right.
 * Once learners have submitted, a rubric change goes through a new version.
 */
export function AssignmentForm({
  title,
  tabs,
  initial,
  criteria: initialCriteria,
  submissionCount,
  updateHref,
  previewHref,
}: {
  title: string
  tabs?: React.ReactNode
  initial: { prompt: string; dueAt: string; requirement: string; revisions: string }
  criteria: RubricCriterion[]
  submissionCount: number
  updateHref: string
  previewHref: string
}) {
  const router = useRouter()
  const [prompt, setPrompt] = React.useState(initial.prompt)
  const [dueAt, setDueAt] = React.useState(initial.dueAt.slice(0, 16))
  const [requirement, setRequirement] = React.useState(initial.requirement)
  const [revisions, setRevisions] = React.useState(initial.revisions)
  const [criteria, setCriteria] = React.useState(initialCriteria)
  const nextId = React.useRef(1)
  const [saved, setSaved] = React.useState(false)

  const rubricChanged = JSON.stringify(criteria) !== JSON.stringify(initialCriteria)
  const total = criteria.reduce((sum, criterion) => sum + (Number(criterion.points) || 0), 0)

  function updateCriterion(id: string, next: Partial<RubricCriterion>) {
    setSaved(false)
    setCriteria((current) => current.map((criterion) => (criterion.id === id ? { ...criterion, ...next } : criterion)))
  }

  return (
    <>
      <PageHeader
        title={title}
        status={saved ? <SaveState>Saved</SaveState> : undefined}
        actions={
          <Button
            size="lg"
            onClick={() => {
              if (rubricChanged && submissionCount > 0) router.push(updateHref)
              else setSaved(true)
            }}
          >
            Save assignment
          </Button>
        }
      >
        {tabs}
      </PageHeader>

      <SplitLayout
        ratio="balanced"
        main={
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="assignment-prompt">Assignment prompt</FieldLabel>
              <Textarea
                id="assignment-prompt"
                value={prompt}
                rows={3}
                onChange={(event) => {
                  setSaved(false)
                  setPrompt(event.target.value)
                }}
                className="text-base"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="assignment-due">Due</FieldLabel>
              <Input
                id="assignment-due"
                type="datetime-local"
                value={dueAt}
                onChange={(event) => {
                  setSaved(false)
                  setDueAt(event.target.value)
                }}
                className="h-10 w-fit"
              />
            </Field>
            <SelectField
              id="assignment-requirement"
              label="Submission requirement"
              items={[
                { value: 'one-photo', label: 'One photograph · JPG or PNG' },
                { value: 'up-to-three', label: 'Up to three photographs · JPG or PNG' },
                { value: 'document', label: 'One document · PDF' },
              ]}
              value={requirement}
              onChange={setRequirement}
            />
            <SelectField
              id="assignment-revisions"
              label="Revisions"
              items={[
                { value: 'when-requested', label: 'Allowed when requested' },
                { value: 'never', label: 'Not allowed' },
              ]}
              value={revisions}
              onChange={setRevisions}
            />
          </FieldGroup>
        }
        aside={
          <section aria-labelledby="rubric-title" className="flex flex-col gap-4">
            <h2 id="rubric-title" className="text-base font-semibold">
              Grading rubric
            </h2>
            <ul className="flex flex-col divide-y rounded-lg border">
              {criteria.map((criterion, index) => (
                <li key={criterion.id} className="flex items-center gap-3 px-3 py-2">
                  <Input
                    aria-label={`Criterion ${index + 1}`}
                    value={criterion.title}
                    onChange={(event) => updateCriterion(criterion.id, { title: event.target.value })}
                    className="h-10 flex-1 border-transparent shadow-none hover:border-input"
                  />
                  <div className="flex items-center gap-2">
                    <Input
                      aria-label={`${criterion.title || `Criterion ${index + 1}`} points`}
                      type="number"
                      min={1}
                      value={String(criterion.points)}
                      onChange={(event) => updateCriterion(criterion.id, { points: Number(event.target.value) })}
                      className="h-10 w-16 text-right tabular-nums"
                    />
                    <span className="text-sm text-muted-foreground">points</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${criterion.title || `criterion ${index + 1}`}`}
                    disabled={criteria.length === 1}
                    onClick={() => setCriteria((current) => current.filter((item) => item.id !== criterion.id))}
                  >
                    <XIcon />
                  </Button>
                </li>
              ))}
              <li className="flex items-center justify-between px-6 py-3 font-semibold">
                <span>Total</span>
                <span className="pr-12 tabular-nums">{plural(total, 'point')}</span>
              </li>
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="ghost"
                className="text-muted-foreground"
                onClick={() =>
                  setCriteria((current) => [...current, { id: `criterion-${nextId.current++}`, title: '', points: 5 }])
                }
              >
                <PlusIcon data-icon="inline-start" />
                Add criterion
              </Button>
              <Link href={previewHref} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
                Preview assignment
              </Link>
            </div>
            {submissionCount > 0 && (
              <FieldDescription>
                {plural(submissionCount, 'submission')} use this rubric. Saving a rubric change creates a new version,
                and you choose which work it applies to.
              </FieldDescription>
            )}
          </section>
        }
      />
    </>
  )
}
