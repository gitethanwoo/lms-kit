'use client'

import * as React from 'react'

import { toast } from 'sonner'

import { Photo } from '@/components/lms/photo'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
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
  title,
  courseSlug,
  quizSlug,
  questions,
  initialAnswers,
  attemptNumber,
  attemptsAllowed,
  restored: restoredByLink,
}: {
  title: string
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
  const [error, setError] = React.useState<string>()
  const [submitting, startSubmit] = React.useTransition()
  const saves = React.useRef(0)

  React.useEffect(() => {
    const restored = () =>
      toast.success('Connection restored', {
        id: 'quiz-restored',
        description: 'Your answers are saved.',
        // The quiz's footer holds Next where toasts usually appear.
        position: 'top-center',
      })
    if (restoredByLink) {
      restored()
      const url = new URL(window.location.href)
      url.searchParams.delete('restored')
      window.history.replaceState(window.history.state, '', url)
    }
    window.addEventListener('online', restored)
    return () => window.removeEventListener('online', restored)
  }, [restoredByLink])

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
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col gap-8">
      <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <h1 className="font-medium text-foreground">{title}</h1>
        <span aria-hidden>·</span>
        <span>
          Attempt {attemptNumber} of {attemptsAllowed}
        </span>
        <span className="ml-auto" aria-live="polite">
          {saveLabels[saveState]}
        </span>
      </div>

      <fieldset
        className="flex min-w-0 flex-1 flex-col gap-6"
        key={question.id}
        disabled={submitting}
      >
        <legend className="mb-6 max-w-3xl font-heading text-2xl leading-snug font-semibold tracking-tight sm:text-3xl">
          {question.prompt}
        </legend>
        <div
          className={
            question.image
              ? 'grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'
              : 'max-w-2xl'
          }
        >
          {question.image && (
            <Photo image={question.image} sizes="(min-width: 1024px) 45vw, 100vw" />
          )}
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
                  className="cursor-pointer gap-3 rounded-lg border px-4 py-3.5 text-base leading-normal font-normal hover:bg-muted/50 has-data-checked:border-primary has-data-checked:bg-accent"
                >
                  <RadioGroupItem id={id} value={String(choiceIndex)} />
                  <span>{choice}</span>
                </Label>
              )
            })}
          </RadioGroup>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="sticky bottom-0 -mx-1 flex items-center gap-4 border-t bg-background px-1 py-4">
        <Button
          variant="outline"
          size="lg"
          disabled={index === 0 || submitting}
          onClick={() => setIndex(index - 1)}
        >
          Back
        </Button>
        <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-1.5">
          <Progress
            value={((questions.length - unanswered) / questions.length) * 100}
            aria-label="Questions answered"
            className="w-full"
          />
          <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
            Question {index + 1} of {questions.length}
            {last && unanswered > 0 && ` · ${unanswered} unanswered`}
          </span>
        </div>
        {last ? (
          <Button size="lg" disabled={unanswered > 0 || submitting} onClick={submit}>
            {submitting ? 'Submitting…' : 'Submit quiz'}
          </Button>
        ) : (
          <Button size="lg" onClick={() => setIndex(index + 1)}>
            Next
          </Button>
        )}
      </div>
    </div>
  )
}
