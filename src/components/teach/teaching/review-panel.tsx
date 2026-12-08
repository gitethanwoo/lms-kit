'use client'

import { ChevronDownIcon, RotateCcwIcon } from 'lucide-react'
import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
 * Rubric scores and feedback for the latest attempt, sent with one Return
 * button; asking for a revision instead is in its menu. Returning a grade
 * needs a score on every row; a revision request needs feedback.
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

  const formRef = React.useRef<HTMLFormElement>(null)
  // Which way the work goes back: set just before the form is sent.
  const outcomeRef = React.useRef<HTMLInputElement>(null)
  const canRevise = hasFeedback && !pending

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-6">
      <Input type="hidden" name="submissionId" value={submissionId} />
      <Input ref={outcomeRef} type="hidden" name="outcome" defaultValue="graded" />
      <fieldset className="flex flex-col gap-3" disabled={pending}>
        <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold">
          <span>Grade</span>
          <span className="tabular-nums" aria-live="polite">
            {total ?? '—'} / {max}
          </span>
        </legend>
        <div className="divide-y rounded-lg border">
          {criteria.map((criterion) => {
            const id = `score-${criterion.id}`
            return (
              <div key={criterion.id} className="flex items-center justify-between gap-4 px-3 py-2">
                <Label htmlFor={id} className="font-normal">
                  {criterion.title}
                </Label>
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
        </div>
      </fieldset>

      <Field>
        <FieldLabel htmlFor="feedback" className="font-semibold">
          Feedback
        </FieldLabel>
        <Textarea
          id="feedback"
          name="feedback"
          rows={5}
          value={feedback}
          disabled={pending}
          placeholder="What works, and what to try next"
          onChange={(event) => setFeedback(event.target.value)}
        />
      </Field>

      {state?.error && <Notice live tone="warning" title={state.error} />}

      <div className="flex flex-col gap-2">
        <div className="flex">
          <Button
            type="submit"
            size="lg"
            className="flex-1 rounded-r-none"
            disabled={pending || !complete}
            onClick={() => {
              if (outcomeRef.current) outcomeRef.current.value = 'graded'
              setSending('graded')
            }}
          >
            {pending && sending === 'graded' ? 'Returning…' : 'Return'}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  size="icon-lg"
                  aria-label="More ways to return"
                  disabled={pending}
                  className="rounded-l-none border-l border-l-primary-foreground/20"
                />
              }
            >
              <ChevronDownIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuItem
                disabled={!canRevise}
                onClick={() => {
                  if (outcomeRef.current) outcomeRef.current.value = 'revision-requested'
                  setSending('revision-requested')
                  formRef.current?.requestSubmit()
                }}
              >
                <RotateCcwIcon />
                {mode === 'review' ? 'Request revision' : 'Request another revision'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="text-xs text-muted-foreground">
          {pending && sending === 'revision-requested'
            ? 'Sending…'
            : !complete
              ? 'Score every row to return a grade. A revision request needs feedback.'
              : 'Returns the grade and feedback, and emails both.'}
        </p>
      </div>
    </form>
  )
}
