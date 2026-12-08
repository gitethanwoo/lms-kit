'use client'

import { PlusIcon, XIcon } from 'lucide-react'
import * as React from 'react'

import { PublishStateBadge } from '@/components/lms/status-badge'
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
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { plural } from '@/lms/format'
import type { RubricCriterion } from '@/lms/types'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { saveAssignmentAction } from './actions'
import { EditorHeader } from './editor-header'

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
      <Input type="hidden" name={name} value={value} />
      <Select items={items} value={value} onValueChange={(next) => onChange(String(next))}>
        <SelectTrigger id={id} className="h-9 w-full">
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
 * 07 · Define an assignment: instructions and rubric in the main column,
 * due date and hand-in rules beside them.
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

  const meta = dirty
    ? 'Unsaved changes'
    : status.hasDraft
      ? `Version ${status.draftNumber} in draft`
      : undefined

  return (
    <form action={action} className="flex flex-col gap-6">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="assignment" value={assignmentSlug} />
      <Input type="hidden" name="rubric" value={rubric} />
      <EditorHeader
        title={title}
        state={
          <PublishStateBadge
            state={status.published ? 'published' : 'draft'}
            hasDraft={status.hasDraft}
          />
        }
        meta={meta}
        tabs={tabs}
        previewHref={previewHref}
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
      />
      {notice}
      <ActionMessage state={state} pending={pending} />

      <fieldset
        disabled={!canEdit}
        className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-0"
      >
        <div className="flex min-w-0 flex-col gap-10 lg:pr-10">
          <Field>
            <FieldLabel htmlFor="assignment-prompt">Instructions</FieldLabel>
            <Textarea
              id="assignment-prompt"
              name="prompt"
              value={values.prompt}
              rows={4}
              maxLength={5000}
              onChange={(event) => set({ prompt: event.target.value })}
              className="text-base"
            />
          </Field>

          <section aria-labelledby="rubric-title" className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 id="rubric-title" className="text-base font-semibold">
                Grading rubric
              </h2>
              {submissionCount > 0 && status.published && (
                <p className="text-sm text-muted-foreground">
                  {plural(submissionCount, 'submission')} were handed in under the published rubric.
                  A change is saved as a new version, and you review it before it applies.
                </p>
              )}
            </div>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="pl-4">Criterion</TableHead>
                    <TableHead className="w-28 text-right">Points</TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">Remove</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {criteria.map((criterion, index) => (
                    <TableRow key={criterion.id} className="hover:bg-transparent">
                      <TableCell className="py-1.5 pl-2">
                        <Input
                          aria-label={`Criterion ${index + 1}`}
                          placeholder="What you’ll look for"
                          value={criterion.title}
                          maxLength={120}
                          onChange={(event) =>
                            updateCriterion(criterion.id, { title: event.target.value })
                          }
                          className="h-9 border-transparent shadow-none hover:border-input"
                        />
                      </TableCell>
                      <TableCell className="py-1.5">
                        <Input
                          aria-label={`${criterion.title || `Criterion ${index + 1}`} points`}
                          type="number"
                          min={1}
                          max={100}
                          value={String(criterion.points)}
                          onChange={(event) =>
                            updateCriterion(criterion.id, { points: Number(event.target.value) })
                          }
                          className="ml-auto h-9 w-20 text-right tabular-nums"
                        />
                      </TableCell>
                      <TableCell className="py-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove ${criterion.title || `criterion ${index + 1}`}`}
                          disabled={criteria.length === 1}
                          onClick={() =>
                            setCriteria((current) =>
                              current.filter((item) => item.id !== criterion.id),
                            )
                          }
                        >
                          <XIcon />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell className="pl-4 font-semibold">Total</TableCell>
                    <TableCell className="pr-5 text-right font-semibold tabular-nums">
                      {total}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="w-fit text-muted-foreground"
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
          </section>
        </div>

        <aside aria-label="Details" className="flex flex-col lg:border-l lg:pl-8">
          <FieldGroup className="gap-6">
            <Field>
              <FieldLabel htmlFor="assignment-due">Due</FieldLabel>
              <Input
                id="assignment-due"
                name="dueAt"
                type="datetime-local"
                value={values.dueAt}
                onChange={(event) => set({ dueAt: event.target.value })}
                className="h-9"
              />
              <FieldDescription>In {timeZone}. Leave it empty for no due date.</FieldDescription>
            </Field>
            <SelectField
              id="assignment-requirement"
              name="requirement"
              label="Learners hand in"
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
        </aside>
      </fieldset>
    </form>
  )
}
