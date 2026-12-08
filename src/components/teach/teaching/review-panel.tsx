'use client'

import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { RubricCriterion } from '@/lms/types'

import { reviewSubmissionAction } from './actions'

type Outcome = 'revision-requested' | 'graded'

/**
 * Rubric scores and feedback for the latest attempt. Requesting a revision
 * needs feedback; returning a grade needs a score on every rubric row.
 */
export function ReviewPanel({
  submissionId,
  mode,
  criteria,
  initialScores = {},
  initialFeedback = '',
}: {
  submissionId: string
  /** `review`: first look, revision is the main action. `grade`: a resubmission. */
  mode: 'review' | 'grade'
  criteria: RubricCriterion[]
  initialScores?: Record<string, number>
  initialFeedback?: string
}) {
  const [state, formAction, pending] = React.useActionState(reviewSubmissionAction, undefined)
  const [scores, setScores] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      criteria.map((criterion) => [criterion.id, initialScores[criterion.id]?.toString() ?? '']),
    ),
  )
  const [feedback, setFeedback] = React.useState(initialFeedback)
  const [sending, setSending] = React.useState<Outcome | null>(null)

  const max = criteria.reduce((sum, criterion) => sum + criterion.points, 0)
  const values = criteria.map((criterion) => Number.parseInt(scores[criterion.id] ?? '', 10))
  const complete = values.every(
    (value, index) => Number.isFinite(value) && value >= 0 && value <= criteria[index].points,
  )
  const total = complete ? values.reduce((sum, value) => sum + value, 0) : undefined
  const hasFeedback = feedback.trim().length > 0

  const submitButton = (
    outcome: Outcome,
    label: string,
    props: React.ComponentProps<typeof Button>,
  ) => (
    <Button
      type="submit"
      name="outcome"
      value={outcome}
      size="lg"
      disabled={pending || (outcome === 'graded' ? !complete : !hasFeedback)}
      onClick={() => setSending(outcome)}
      {...props}
    >
      {pending && sending === outcome
        ? outcome === 'graded'
          ? 'Returning grade…'
          : 'Sending…'
        : label}
    </Button>
  )

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <Input type="hidden" name="submissionId" value={submissionId} />
      <fieldset className="flex flex-col gap-3" disabled={pending}>
        <legend className="mb-3 text-base font-semibold">Rubric</legend>
        <div className="divide-y rounded-lg border">
          {criteria.map((criterion) => {
            const id = `score-${criterion.id}`
            return (
              <div key={criterion.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <Label htmlFor={id}>{criterion.title}</Label>
                <InputGroup className="w-24">
                  <InputGroupInput
                    id={id}
                    name={`score:${criterion.id}`}
                    inputMode="numeric"
                    type="number"
                    min={0}
                    max={criterion.points}
                    step={1}
                    placeholder="—"
                    value={scores[criterion.id]}
                    onChange={(event) =>
                      setScores((current) => ({ ...current, [criterion.id]: event.target.value }))
                    }
                    className="text-right tabular-nums"
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>/ {criterion.points}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </div>
            )
          })}
          <div className="flex items-center justify-between gap-4 px-4 py-3 font-semibold">
            <span>Total</span>
            <span className="pr-3 tabular-nums" aria-live="polite">
              {total ?? '—'} / {max}
            </span>
          </div>
        </div>
      </fieldset>

      <Field>
        <FieldLabel htmlFor="feedback" className="text-base font-semibold">
          Feedback
        </FieldLabel>
        <Textarea
          id="feedback"
          name="feedback"
          rows={5}
          value={feedback}
          disabled={pending}
          onChange={(event) => setFeedback(event.target.value)}
        />
      </Field>

      {state?.error && <Notice live tone="warning" title={state.error} />}

      {mode === 'review' ? (
        <div className="flex flex-wrap items-center gap-2">
          {submitButton('revision-requested', 'Request revision', {})}
          {submitButton('graded', 'Return grade', { variant: 'outline' })}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {submitButton('graded', 'Return grade', {})}
          {submitButton('revision-requested', 'Request another revision', { variant: 'ghost' })}
        </div>
      )}
      {!complete && !hasFeedback && (
        <p className="-mt-5 text-sm text-muted-foreground">
          Write feedback to request a revision, or score every row to return a grade.
        </p>
      )}
    </form>
  )
}
