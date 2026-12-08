import Link from 'next/link'
import { PlusIcon } from 'lucide-react'

import { courseCrumbs, coursePath, loadQuiz } from '@/components/teach/authoring/load'
import { QuizQuestionEditor } from '@/components/teach/authoring/quiz-question-editor'
import { QuizSettings } from '@/components/teach/authoring/quiz-settings'
import { SaveDraftButton } from '@/components/teach/authoring/save-draft-button'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { Button } from '@/components/ui/button'
import { param, type ScreenProps } from '@/lms/page-props'
import { cn } from '@/lib/utils'

type Params = { course: string; quiz: string }

/** 34 · Build a quiz. `?question=` selects a question (1-based); defaults to Hard light. */
export default async function QuizEditorPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, quiz: quizSlug } = await params
  const { course, quiz } = loadQuiz(courseSlug, quizSlug)
  const base = `${coursePath(course)}/quizzes/${quiz.slug}`

  const requested = Number(param((await searchParams).question))
  const fallback = Math.min(2, quiz.questions.length)
  const number = requested >= 1 && requested <= quiz.questions.length ? requested : fallback
  const question = quiz.questions[number - 1]

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: quiz.title })} />
      <Page width="wide">
        <PageHeader title={quiz.title} actions={<SaveDraftButton>Save quiz draft</SaveDraftButton>} />
        <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Questions" className="flex flex-col gap-1">
            <ol className="flex flex-col gap-1">
              {quiz.questions.map((item, index) => {
                const active = index + 1 === number
                return (
                  <li key={item.id}>
                    <Link
                      href={`${base}?question=${index + 1}`}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted',
                        active && 'bg-muted font-medium',
                      )}
                    >
                      <span className="w-4 text-muted-foreground tabular-nums">{index + 1}</span>
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ol>
            <Button variant="ghost" className="w-fit text-muted-foreground">
              <PlusIcon data-icon="inline-start" />
              Add question
            </Button>
          </nav>
          {question ? (
            <div className="flex max-w-3xl flex-col gap-8 lg:border-l lg:pl-8">
              <QuizQuestionEditor key={question.id} question={question} />
              <QuizSettings attempts={quiz.attemptsAllowed} showExplanations={quiz.showExplanations} />
            </div>
          ) : (
            <p className="text-muted-foreground">Add a question to start the quiz.</p>
          )}
        </div>
      </Page>
    </>
  )
}
