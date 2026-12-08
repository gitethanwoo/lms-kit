import { CheckCircle2Icon, XCircleIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { itemHref, nextLearnerItem } from '@/components/learn/course-data'
import { Photo } from '@/components/lms/photo'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageTitle } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { findOutlineItem, findQuiz, listQuizAttempts, quizScore } from '@/lms/queries'
import { requireEnrollment } from '@/lms/viewer'
import { cn } from '@/lib/utils'

/** 26 · Quiz results: the score, then every question with the answer given. */
export default async function QuizResultsPage({
  params,
  searchParams,
}: ScreenProps<{ course: string; quiz: string }>) {
  const { course: courseSlug, quiz: quizSlug } = await params
  const query = await searchParams
  const { viewer, course } = await requireEnrollment(courseSlug)
  const item = course && findOutlineItem(course, quizSlug)
  if (!course || !item || item.kind !== 'quiz' || item.state !== 'published') notFound()
  const quiz = await findQuiz(course.slug, item.slug, { view: 'learning' })
  if (!quiz || quiz.questions.length === 0) notFound()

  const quizHref = `/learning/${course.slug}/quizzes/${quiz.slug}`
  const all = await listQuizAttempts(quiz, viewer.person.id)
  // Answers and explanations show only for an attempt that has been handed in.
  const attempt = all.filter((candidate) => candidate.submittedAt).at(-1)
  if (!attempt) redirect(quizHref)

  const score = quizScore(quiz, attempt)
  const total = quiz.questions.length
  const requested = Number(param(query.question))
  const focused =
    Number.isInteger(requested) && requested >= 1 && requested <= total ? requested : 0
  const remaining = quiz.attemptsAllowed - all.length
  const inProgress = !all[all.length - 1]?.submittedAt
  const next = nextLearnerItem(course, quiz.slug)

  return (
    <>
      <Topbar
        crumbs={[
          { label: 'My learning', href: '/learning' },
          { label: course.title, href: `/learning/${course.slug}` },
          { label: quiz.title },
        ]}
      />
      <Page width="narrow">
        <header className="flex flex-col gap-1">
          <PageTitle>{quiz.title}</PageTitle>
          <p className="text-muted-foreground">
            Attempt {attempt.number} of {quiz.attemptsAllowed}
            {attempt.submittedAt && ` · Submitted ${formatDateTime(attempt.submittedAt)}`}
          </p>
        </header>

        <section
          aria-label="Score"
          className="flex flex-col gap-4 rounded-lg border p-5 sm:flex-row sm:items-center"
        >
          <div className="flex flex-1 flex-col gap-1">
            <span className="flex items-center gap-3">
              <span className="font-heading text-3xl font-semibold tabular-nums">
                {score.correct} / {score.total}
              </span>
              <StateBadge
                tone={score.passed ? 'done' : 'neutral'}
                icon={score.passed ? CheckCircle2Icon : XCircleIcon}
              >
                {score.passed ? 'Passed' : 'Not passed'}
              </StateBadge>
            </span>
            <span className="text-sm text-muted-foreground">
              {inProgress
                ? 'You have a retake in progress.'
                : remaining > 0
                  ? `${remaining === 1 ? 'One' : remaining} optional ${remaining === 1 ? 'retake' : 'retakes'} left.`
                  : 'No retakes left.'}
            </span>
          </div>
          <div className="flex gap-2">
            {(remaining > 0 || inProgress) && (
              <Link
                href={inProgress ? quizHref : `${quizHref}?retake=1`}
                className={buttonVariants({ variant: 'outline' })}
              >
                {inProgress ? 'Continue retake' : 'Retake'}
              </Link>
            )}
            <Link
              href={next ? itemHref(course.slug, next) : `/learning/${course.slug}`}
              className={buttonVariants()}
            >
              Continue course
            </Link>
          </div>
        </section>

        <ol aria-label="Your answers" className="flex flex-col gap-4">
          {quiz.questions.map((question, index) => {
            const chosen = attempt.answers[index]
            const right = chosen === question.correct
            return (
              <li
                key={question.id}
                id={`question-${index + 1}`}
                className={cn(
                  'flex scroll-mt-20 gap-5 rounded-lg border p-5',
                  focused === index + 1 && 'ring-2 ring-ring',
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <p className="text-sm text-muted-foreground">Question {index + 1}</p>
                  <p className="text-lg font-semibold tracking-tight">{question.prompt}</p>
                  <p
                    className={cn(
                      'flex items-center gap-2 rounded-md px-3 py-2 font-medium',
                      right
                        ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'
                        : 'bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100',
                    )}
                  >
                    {right ? (
                      <CheckCircle2Icon aria-hidden className="size-4 shrink-0" />
                    ) : (
                      <XCircleIcon aria-hidden className="size-4 shrink-0" />
                    )}
                    <span>
                      <span className="sr-only">{right ? 'Correct: ' : 'Incorrect: '}</span>
                      {chosen === null ? 'No answer' : question.choices[chosen]}
                    </span>
                  </p>
                  {!right && (
                    <p className="text-sm">
                      <span className="text-muted-foreground">Correct answer: </span>
                      {question.choices[question.correct]}
                    </p>
                  )}
                  {quiz.showExplanations && question.explanation && (
                    <p className="text-sm text-muted-foreground">{question.explanation}</p>
                  )}
                </div>
                {question.image && (
                  <div className="hidden w-40 shrink-0 sm:block">
                    <Photo image={question.image} sizes="10rem" />
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </Page>
    </>
  )
}
