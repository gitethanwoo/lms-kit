'use client'

import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react'
import * as React from 'react'

import { LinkTabs } from '@/components/lms/link-tabs'
import { PublishStateBadge } from '@/components/lms/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { PublishState, Quiz } from '@/lms/types'
import { cn } from '@/lib/utils'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { saveQuizAction } from './actions'
import { EditorHeader } from './editor-header'
import { QuizQuestionEditor, type EditableQuestion } from './quiz-question-editor'
import { QuizSettings } from './quiz-settings'

function editable(quiz: Quiz): EditableQuestion[] {
  return quiz.questions.map((question) => ({
    key: question.id,
    id: question.id,
    label: question.label,
    prompt: question.prompt,
    image: question.image,
    choices: question.choices,
    correct: question.choices.length ? question.correct : -1,
    explanation: question.explanation,
  }))
}

/** The quiz as the save action takes it, plus new images to upload with it. */
function toInput(
  questions: EditableQuestion[],
  settings: { attempts: number; passMark: number; showExplanations: boolean },
) {
  const uploads: [string, File][] = []
  const input = {
    attemptsAllowed: settings.attempts,
    passMark: settings.passMark,
    showExplanations: settings.showExplanations,
    questions: questions.map((question) => {
      if (question.newImage) uploads.push([question.key, question.newImage])
      return {
        id: question.id,
        label: question.label,
        prompt: question.prompt,
        keepImage: Boolean(question.image) && !question.newImage,
        upload: question.newImage ? question.key : undefined,
        imageFrom: question.imageFrom,
        choices: question.choices.map((text, index) => ({
          text,
          correct: index === question.correct,
        })),
        explanation: question.explanation,
      }
    }),
  }
  return { json: JSON.stringify(input), uploads }
}

/**
 * 34 · Build a quiz: on the Questions tab, the list on the left and the
 * selected question on the right; attempts and pass mark on the Settings tab. Saving writes a draft; learners take the
 * published quiz until this one is published.
 */
export function QuizEditor({
  courseSlug,
  quiz,
  version,
  initialQuestion,
  status,
  canEdit,
  canPublish,
  previewHref,
  notice,
  tab,
  baseHref,
}: {
  courseSlug: string
  quiz: Quiz
  /** Changes whenever the saved quiz changes; the editor then starts over from it. */
  version: string
  initialQuestion: number
  status: { state: PublishState; hasDraft: boolean }
  canEdit: boolean
  canPublish: boolean
  previewHref?: string
  notice?: React.ReactNode
  /** Which tab is open; the selection lives in the URL, the edits in this form. */
  tab: 'questions' | 'settings'
  /** The editor's address, for its tabs. */
  baseHref: string
}) {
  const startSettings = () => ({
    attempts: quiz.attemptsAllowed,
    passMark: quiz.passMark,
    showExplanations: quiz.showExplanations,
  })
  const [questions, setQuestions] = React.useState(() => editable(quiz))
  const [settings, setSettings] = React.useState(startSettings)
  const [selected, setSelected] = React.useState(initialQuestion)
  // Below desktop width the list and the open question take turns on screen.
  const [questionOpen, setQuestionOpen] = React.useState(false)
  const list = React.useRef<HTMLElement>(null)
  const [shown, setShown] = React.useState(version)
  if (shown !== version) {
    setShown(version)
    setQuestions(editable(quiz))
    setSettings(startSettings())
    setSelected((current) => Math.min(current, Math.max(0, quiz.questions.length - 1)))
  }
  const nextId = React.useRef(1)
  const [state, action, pending] = React.useActionState(saveQuizAction, idle)

  const { json, uploads } = toInput(questions, settings)
  const dirty = json !== toInput(editable(quiz), startSettings()).json || uploads.length > 0
  const question = questions[selected]

  function update(key: string, next: Partial<EditableQuestion>) {
    setQuestions((current) =>
      current.map((item) => (item.key === key ? { ...item, ...next } : item)),
    )
  }

  function addQuestion() {
    const key = `new-${nextId.current++}`
    setQuestions((current) => [
      ...current,
      {
        key,
        label: `Question ${current.length + 1}`,
        prompt: '',
        choices: ['', ''],
        correct: 0,
        explanation: '',
      },
    ])
    setSelected(questions.length)
    setQuestionOpen(true)
  }

  /** Copies go at the end: past attempts store answers by question position. */
  function duplicateQuestion(source: EditableQuestion) {
    const key = `new-${nextId.current++}`
    setQuestions((current) => [
      ...current,
      {
        ...source,
        key,
        id: undefined,
        imageFrom: source.id ?? source.imageFrom,
        label: `${source.label} (copy)`,
      },
    ])
    setSelected(questions.length)
    setQuestionOpen(true)
  }

  function closeQuestion() {
    setQuestionOpen(false)
    if (matchMedia('(max-width: 63.999rem)').matches)
      requestAnimationFrame(() => list.current?.scrollIntoView({ block: 'nearest' }))
  }

  function removeQuestion(key: string) {
    setQuestions((current) => current.filter((item) => item.key !== key))
    setSelected((current) => Math.max(0, Math.min(current, questions.length - 2)))
    setSettings((current) => ({
      ...current,
      passMark: Math.min(current.passMark, questions.length - 1),
    }))
    closeQuestion()
  }

  const meta = dirty ? 'Unsaved changes' : undefined

  return (
    <form
      action={(form) => {
        for (const [key, file] of uploads) form.set(`image:${key}`, file)
        return action(form)
      }}
      className="flex flex-col gap-6"
    >
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="quiz" value={quiz.slug} />
      <Input type="hidden" name="data" value={json} />
      <EditorHeader
        title={quiz.title}
        state={<PublishStateBadge state={status.state} hasDraft={status.hasDraft} />}
        meta={meta}
        previewHref={previewHref}
        tabs={
          <LinkTabs
            label="Quiz"
            items={[
              {
                label: 'Questions',
                href: baseHref,
                active: tab === 'questions',
                count: questions.length,
              },
              { label: 'Settings', href: `${baseHref}?tab=settings`, active: tab === 'settings' },
            ]}
          />
        }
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
              {canPublish && (dirty || status.state === 'draft' || status.hasDraft) && (
                <Button type="submit" name="intent" value="publish" size="lg" disabled={pending}>
                  {status.state === 'draft' ? 'Publish quiz' : 'Publish changes'}
                </Button>
              )}
            </>
          )
        }
      />
      {notice}
      <ActionMessage state={state} pending={pending} />
      {tab === 'settings' ? (
        <QuizSettings
          attempts={settings.attempts}
          passMark={settings.passMark}
          questionCount={questions.length}
          showExplanations={settings.showExplanations}
          disabled={!canEdit}
          onChange={(next) => setSettings((current) => ({ ...current, ...next }))}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-0">
          <nav
            ref={list}
            aria-label="Questions"
            className={cn('flex flex-col gap-1 lg:pr-6', questionOpen && 'max-lg:hidden')}
          >
            <ol className="flex flex-col gap-1">
              {questions.map((item, index) => {
                const active = index === selected
                return (
                  <li key={item.key}>
                    <Button
                      variant="ghost"
                      aria-current={active ? 'true' : undefined}
                      onClick={() => {
                        setSelected(index)
                        setQuestionOpen(true)
                      }}
                      className={cn(
                        'h-auto w-full justify-start gap-3 px-3 py-3 text-left font-normal lg:py-2',
                        active && 'lg:bg-muted lg:font-medium',
                      )}
                    >
                      <span className="w-4 text-muted-foreground tabular-nums">{index + 1}</span>
                      <span className="truncate">{item.label || `Question ${index + 1}`}</span>
                      <ChevronRightIcon
                        aria-hidden
                        className="ml-auto text-muted-foreground lg:hidden"
                      />
                    </Button>
                  </li>
                )
              })}
            </ol>
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                className="w-fit text-muted-foreground"
                disabled={questions.length >= 100}
                onClick={addQuestion}
              >
                <PlusIcon data-icon="inline-start" />
                Add question
              </Button>
            )}
          </nav>
          <div
            className={cn(
              'flex max-w-3xl min-w-0 flex-col gap-8 lg:border-l lg:pl-8',
              !questionOpen && 'max-lg:hidden',
            )}
          >
            <Button
              type="button"
              variant="ghost"
              className="-ml-2.5 -mb-4 w-fit text-muted-foreground lg:hidden"
              onClick={closeQuestion}
            >
              <ChevronLeftIcon data-icon="inline-start" />
              All questions
            </Button>
            {question ? (
              <fieldset disabled={!canEdit} className="contents">
                <QuizQuestionEditor
                  key={question.key}
                  question={question}
                  number={selected + 1}
                  onChange={(next) => update(question.key, next)}
                  onDuplicate={() => duplicateQuestion(question)}
                  onRemove={() => removeQuestion(question.key)}
                />
              </fieldset>
            ) : (
              <p className="text-muted-foreground">Add a question to start the quiz.</p>
            )}
          </div>
        </div>
      )}
    </form>
  )
}
