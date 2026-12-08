'use client'

import Link from 'next/link'
import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Textarea } from '@/components/ui/textarea'
import type { RubricCriterion } from '@/lms/types'

type Outcome = 'revision-requested' | 'graded'

/**
 * Rubric scores and feedback for one attempt. Nothing is saved yet: the
 * actions confirm locally and link to where the demo goes next.
 */
export function ReviewPanel({
  mode,
  criteria,
  initialScores = {},
  initialFeedback = '',
  learnerFirstName,
  next,
}: {
  /** `review`: first look, revision is the main action. `grade`: a resubmission. */
  mode: 'review' | 'grade'
  criteria: RubricCriterion[]
  initialScores?: Record<string, number>
  initialFeedback?: string
  learnerFirstName: string
  next: Record<Outcome, { queue: string; learner: string }>
}) {
  const [scores, setScores] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(criteria.map((criterion) => [criterion.id, initialScores[criterion.id]?.toString() ?? ''])),
  )
  const [feedback, setFeedback] = React.useState(initialFeedback)
  const [done, setDone] = React.useState<Outcome | null>(null)

  const max = criteria.reduce((sum, criterion) => sum + criterion.points, 0)
  const values = criteria.map((criterion) => Number.parseInt(scores[criterion.id] ?? '', 10))
  const complete = values.every((value, index) => Number.isFinite(value) && value >= 0 && value <= criteria[index].points)
  const total = complete ? values.reduce((sum, value) => sum + value, 0) : undefined
  const hasFeedback = feedback.trim().length > 0
  const locked = done !== null

  return (
    <form className="flex flex-col gap-8" onSubmit={(event) => event.preventDefault()}>
      <fieldset className="flex flex-col gap-3" disabled={locked}>
        <legend className="mb-3 text-base font-semibold">Rubric</legend>
        <div className="divide-y rounded-lg border">
          {criteria.map((criterion) => {
            const id = `score-${criterion.id}`
            return (
              <div key={criterion.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <label htmlFor={id} className="text-sm font-medium">
                  {criterion.title}
                </label>
                <InputGroup className="w-24">
                  <InputGroupInput
                    id={id}
                    inputMode="numeric"
                    type="number"
                    min={0}
                    max={criterion.points}
                    placeholder="—"
                    value={scores[criterion.id]}
                    onChange={(event) => setScores((current) => ({ ...current, [criterion.id]: event.target.value }))}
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
          rows={5}
          value={feedback}
          disabled={locked}
          onChange={(event) => setFeedback(event.target.value)}
        />
      </Field>

      {done ? (
        <div className="flex flex-col gap-3">
          <Notice
            live
            tone="success"
            title={done === 'graded' ? `Grade returned: ${total} / ${max}` : 'Revision requested'}
          >
            {done === 'graded'
              ? `${learnerFirstName} can now read the grade and your feedback.`
              : `${learnerFirstName} can now read your feedback and send a revision.`}
          </Notice>
          <div className="flex flex-wrap gap-2">
            <Link href={next[done].queue} className={buttonVariants({ variant: 'outline' })}>
              Back to queue
            </Link>
            <Link href={next[done].learner} className={buttonVariants({ variant: 'ghost' })}>
              See {learnerFirstName}’s view
            </Link>
          </div>
        </div>
      ) : mode === 'review' ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="lg" disabled={!hasFeedback} onClick={() => setDone('revision-requested')}>
            Request revision
          </Button>
          <Button size="lg" variant="outline" disabled={!complete} onClick={() => setDone('graded')}>
            Return grade
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="lg" disabled={!complete} onClick={() => setDone('graded')}>
            Return grade
          </Button>
          <Button size="lg" variant="ghost" disabled={!hasFeedback} onClick={() => setDone('revision-requested')}>
            Request another revision
          </Button>
        </div>
      )}
    </form>
  )
}
