'use client'

import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Photo } from '@/components/lms/photo'
import { PageActions } from '@/components/shell/page'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

import { answerQuestionAction, submitQuizAction } from './actions'
import type { OpenQuestion } from './course-data'

/**
 * Where to resume. After an interruption the learner returns to the last
 * question they answered, to see it was saved; otherwise to the first open one.
 */
function startIndex(answers: (number | null)[], restored: boolean) {
  if (restored) {
    const lastAnswered = answers.reduce<number>(
      (last, answer, i) => (answer === null ? last : i),
      -1,
    )
    if (lastAnswered !== -1) return lastAnswered
  }
  const firstOpen = answers.findIndex((answer) => answer === null)
  // Everything answered: the last question, where Submit is.
  return firstOpen === -1 ? answers.length - 1 : firstOpen
}

type SaveState = 'idle' | 'saving' | 'saved' | 'failed'

const saveLabels: Record<SaveState, string> = {
  idle: '',
  saving: 'Saving answer…',
  saved: 'Answer saved',
  failed: 'Answer not saved',
}

/**
 * One quiz attempt, a question at a time. Each answer is saved as it's chosen;
 * submitting sends them all, and the server grades them. The questions carry
 * no answer key.
 */
export function QuizRunner({
  courseSlug,
  quizSlug,
  questions,
  initialAnswers,
  attemptNumber,
  attemptsAllowed,
  restored: restoredByLink,
}: {
  courseSlug: string
  quizSlug: string
  questions: OpenQuestion[]
  initialAnswers: (number | null)[]
  attemptNumber: number
  attemptsAllowed: number
  restored: boolean
}) {
  const [answers, setAnswers] = React.useState(initialAnswers)
  const [index, setIndex] = React.useState(() => startIndex(initialAnswers, restoredByLink))
  const [saveState, setSaveState] = React.useState<SaveState>('idle')
  const [restored, setRestored] = React.useState(restoredByLink)
  const [error, setError] = React.useState<string>()
  const [submitting, startSubmit] = React.useTransition()
  const saves = React.useRef(0)

  React.useEffect(() => {
    const onOnline = () => setRestored(true)
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])

  const question = questions[index]
  const last = index === questions.length - 1
  const answer = answers[index]
  const unanswered = answers.filter((value) => value === null).length

  async function choose(value: string) {
    const choice = Number(value)
    const at = index
    setAnswers((current) => current.map((existing, i) => (i === at ? choice : existing)))
    setError(undefined)
    setSaveState('saving')
    const save = ++saves.current
    const result = await answerQuestionAction(courseSlug, quizSlug, at, choice).catch(() => ({
      error: 'Your answer isn’t saved yet. Check your connection; it’s sent when you submit.',
    }))
    if (save !== saves.current) return
    if (result.error) {
      setSaveState('failed')
      setError(result.error)
    } else {
      setSaveState('saved')
    }
  }

  function submit() {
    setError(undefined)
    startSubmit(async () => {
      const result = await submitQuizAction(courseSlug, quizSlug, answers).catch(() => ({
        error: 'The quiz wasn’t submitted. Check your connection and try again.',
      }))
      if (result?.error) setError(result.error)
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {restored && (
        <Notice tone="success" title="Connection restored. Your answers are saved." live />
      )}

      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>
          Attempt {attemptNumber} of {attemptsAllowed}
        </span>
        <span aria-live="polite">
          Question {index + 1} of {questions.length}
        </span>
        <span aria-live="polite">
          {saveLabels[saveState]}
        </span>
      </p>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {question.image && <Photo image={question.image} sizes="(min-width: 1024px) 45vw, 100vw" />}
        <fieldset className="flex min-w-0 flex-col gap-4" key={question.id} disabled={submitting}>
          <legend className="mb-4 text-xl font-semibold tracking-tight">{question.prompt}</legend>
          <RadioGroup
            value={answer === null ? '' : String(answer)}
            onValueChange={(value) => void choose(String(value))}
            className="gap-3"
          >
            {question.choices.map((choice, choiceIndex) => {
              const id = `${question.id}-${choiceIndex}`
              return (
                <Label
                  key={id}
                  htmlFor={id}
                  className="cursor-pointer gap-3 rounded-lg border px-4 py-3 text-base leading-normal font-normal has-data-checked:border-primary has-data-checked:bg-accent"
                >
                  <RadioGroupItem id={id} value={String(choiceIndex)} />
                  <span>{choice}</span>
                </Label>
              )
            })}
          </RadioGroup>
        </fieldset>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <PageActions start={last && unanswered > 0 ? `${unanswered} unanswered` : undefined}>
        <Button
          variant="outline"
          size="lg"
          disabled={index === 0 || submitting}
          onClick={() => setIndex(index - 1)}
        >
          Previous
        </Button>
        {last ? (
          <Button size="lg" disabled={unanswered > 0 || submitting} onClick={submit}>
            {submitting ? 'Submitting…' : 'Submit quiz'}
          </Button>
        ) : (
          <Button size="lg" onClick={() => setIndex(index + 1)}>
            Next question
          </Button>
        )}
      </PageActions>
    </div>
  )
}
