'use client'

import { PlusIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { PageHeader, SplitLayout } from '@/components/shell/page'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { plural } from '@/lms/format'
import type { RubricCriterion } from '@/lms/types'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { saveAssignmentAction } from './actions'

type Option = { value: string; label: string }

function SelectField({
  id,
  name,
  label,
  items,
  value,
  onChange,
}: {
  id: string
  name: string
  label: string
  items: Option[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input type="hidden" name={name} value={value} />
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

type Values = { prompt: string; dueAt: string; requirement: string; revisions: string }

const isNew = (id: string) => id.startsWith('new-')

const rubricShape = (criteria: RubricCriterion[]) =>
  JSON.stringify(criteria.map(({ id, title, points }) => [isNew(id) ? '' : id, title, points]))

/**
 * 07 · Define an assignment: instructions on the left, rubric on the right.
 * Saving writes a draft; learners are graded against the published rubric
 * until the draft is published. Once work has been handed in, publishing a
 * rubric change goes through the version screen.
 */
export function AssignmentForm({
  courseSlug,
  assignmentSlug,
  title,
  version,
  tabs,
  notice,
  initial,
  requirementOptions,
  timeZone,
  criteria: initialCriteria,
  publishedCriteria,
  status,
  submissionCount,
  canEdit,
  canPublish,
  updateHref,
  previewHref,
}: {
  courseSlug: string
  assignmentSlug: string
  title: string
  /** Changes whenever the saved assignment changes; the form then starts over from it. */
  version: string
  tabs?: React.ReactNode
  notice?: React.ReactNode
  initial: Values
  requirementOptions: Option[]
  /** "New York time": the zone the due date is entered in. */
  timeZone: string
  /** The rubric being edited: the draft's, else the published one. */
  criteria: RubricCriterion[]
  /** The rubric learners are graded against, if the assignment is published. */
  publishedCriteria?: RubricCriterion[]
  status: { published: boolean; hasDraft: boolean; draftNumber?: number; liveNumber?: number }
  submissionCount: number
  canEdit: boolean
  canPublish: boolean
  updateHref: string
  previewHref: string
}) {
  const [values, setValues] = React.useState(initial)
  const [criteria, setCriteria] = React.useState(initialCriteria)
  const [shown, setShown] = React.useState(version)
  if (shown !== version) {
    setShown(version)
    setValues(initial)
    setCriteria(initialCriteria)
  }
  const nextId = React.useRef(1)
  const [state, action, pending] = React.useActionState(saveAssignmentAction, idle)

  const set = (next: Partial<Values>) => setValues((current) => ({ ...current, ...next }))
  const dirty =
    JSON.stringify(values) !== JSON.stringify(initial) ||
    rubricShape(criteria) !== rubricShape(initialCriteria)
  const total = criteria.reduce((sum, criterion) => sum + (Number(criterion.points) || 0), 0)
  const rubricDiffers =
    Boolean(publishedCriteria) && rubricShape(criteria) !== rubricShape(publishedCriteria ?? [])
  const versionsWork = status.published && rubricDiffers && submissionCount > 0

  const rubric = JSON.stringify(
    criteria.map(({ id, title, points }) => ({ id: isNew(id) ? undefined : id, title, points })),
  )

  function updateCriterion(id: string, next: Partial<RubricCriterion>) {
    setCriteria((current) =>
      current.map((criterion) => (criterion.id === id ? { ...criterion, ...next } : criterion)),
    )
  }

  const statusText = dirty
    ? 'Unsaved changes'
    : !status.published
      ? 'Draft · not published'
      : status.hasDraft
        ? `Published · version ${status.draftNumber} in draft`
        : 'Published'

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="course" value={courseSlug} />
      <input type="hidden" name="assignment" value={assignmentSlug} />
      <input type="hidden" name="rubric" value={rubric} />
      <PageHeader
        title={title}
        status={<span className="text-sm text-muted-foreground">{statusText}</span>}
        actions={
          canEdit && (
            <>
              <Button
                type="submit"
                name="intent"
                value="draft"
                variant={canPublish ? 'outline' : 'default'}
                size="lg"
                disabled={pending || !dirty}
              >
                {pending ? 'Saving…' : 'Save draft'}
              </Button>
              {canPublish && (dirty || !status.published || status.hasDraft) && (
                <Button type="submit" name="intent" value="publish" size="lg" disabled={pending}>
                  {versionsWork
                    ? `Review version ${status.draftNumber ?? (status.liveNumber ?? 0) + 1}`
                    : status.published
                      ? 'Publish changes'
                      : 'Publish assignment'}
                </Button>
              )}
            </>
          )
        }
      >
        {tabs}
      </PageHeader>
      {notice}
      <ActionMessage state={state} pending={pending} />

      <fieldset disabled={!canEdit} className="contents">
        <SplitLayout
          ratio="balanced"
          main={
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="assignment-prompt">Assignment prompt</FieldLabel>
                <Textarea
                  id="assignment-prompt"
                  name="prompt"
                  value={values.prompt}
                  rows={3}
                  maxLength={5000}
                  onChange={(event) => set({ prompt: event.target.value })}
                  className="text-base"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="assignment-due">Due</FieldLabel>
                <Input
                  id="assignment-due"
                  name="dueAt"
                  type="datetime-local"
                  value={values.dueAt}
                  onChange={(event) => set({ dueAt: event.target.value })}
                  className="h-10 w-fit"
                />
                <FieldDescription>
                  In {timeZone}. Leave it empty for no due date.
                </FieldDescription>
              </Field>
              <SelectField
                id="assignment-requirement"
                name="requirement"
                label="Submission requirement"
                items={requirementOptions}
                value={values.requirement}
                onChange={(requirement) => set({ requirement })}
              />
              <SelectField
                id="assignment-revisions"
                name="revisions"
                label="Revisions"
                items={[
                  { value: 'when-requested', label: 'Allowed when requested' },
                  { value: 'never', label: 'Not allowed' },
                ]}
                value={values.revisions}
                onChange={(revisions) => set({ revisions })}
              />
            </FieldGroup>
          }
          aside={
            <section aria-labelledby="rubric-title" className="flex flex-col gap-4">
              <h2 id="rubric-title" className="text-base font-semibold">
                Grading rubric
                {status.hasDraft && rubricDiffers && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    Version {status.draftNumber} draft
                  </span>
                )}
              </h2>
              <ul className="flex flex-col divide-y rounded-lg border">
                {criteria.map((criterion, index) => (
                  <li key={criterion.id} className="flex items-center gap-3 px-3 py-2">
                    <Input
                      aria-label={`Criterion ${index + 1}`}
                      value={criterion.title}
                      maxLength={120}
                      onChange={(event) => updateCriterion(criterion.id, { title: event.target.value })}
                      className="h-10 flex-1 border-transparent shadow-none hover:border-input"
                    />
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={`${criterion.title || `Criterion ${index + 1}`} points`}
                        type="number"
                        min={1}
                        max={100}
                        value={String(criterion.points)}
                        onChange={(event) =>
                          updateCriterion(criterion.id, { points: Number(event.target.value) })
                        }
                        className="h-10 w-16 text-right tabular-nums"
                      />
                      <span className="text-sm text-muted-foreground">points</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${criterion.title || `criterion ${index + 1}`}`}
                      disabled={criteria.length === 1}
                      onClick={() =>
                        setCriteria((current) => current.filter((item) => item.id !== criterion.id))
                      }
                    >
                      <XIcon />
                    </Button>
                  </li>
                ))}
                {criteria.length === 0 && (
                  <li className="px-6 py-3 text-sm text-muted-foreground">No criteria yet.</li>
                )}
                <li className="flex items-center justify-between px-6 py-3 font-semibold">
                  <span>Total</span>
                  <span className="pr-12 tabular-nums">{plural(total, 'point')}</span>
                </li>
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-muted-foreground"
                  disabled={criteria.length >= 20}
                  onClick={() =>
                    setCriteria((current) => [
                      ...current,
                      { id: `new-${nextId.current++}`, title: '', points: 5 },
                    ])
                  }
                >
                  <PlusIcon data-icon="inline-start" />
                  Add criterion
                </Button>
                <span className="flex gap-4">
                  {status.hasDraft && rubricDiffers && !dirty && (
                    <Link
                      href={updateHref}
                      className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                    >
                      Compare versions
                    </Link>
                  )}
                  <Link
                    href={previewHref}
                    className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                  >
                    Preview assignment
                  </Link>
                </span>
              </div>
              {submissionCount > 0 && status.published && (
                <FieldDescription>
                  {plural(submissionCount, 'submission')} were handed in under the published
                  rubric. A rubric change is saved as a new version, and you review it before it
                  applies.
                </FieldDescription>
              )}
            </section>
          }
        />
      </fieldset>
    </form>
  )
}
