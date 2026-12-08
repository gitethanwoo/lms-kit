import { CheckCircle2Icon, ChevronLeftIcon, ChevronRightIcon, XCircleIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { at, itemHref, LEARNER_ID, nextLearnerItem } from '@/components/learn/course-data'
import { Photo } from '@/components/lms/photo'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageActions, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import { findCourse, findQuiz, listQuizAttempts, quizScore } from '@/lms/queries'
import { cn } from '@/lib/utils'

/** 26 · Quiz results, reviewing one question at a time. */
export default async function QuizResultsPage({
  params,
  searchParams,
}: ScreenProps<{ course: string; quiz: string }>) {
  const { course: courseSlug, quiz: quizSlug } = await params
  const query = await searchParams
  const moment = await momentFrom(searchParams, 'quiz-done')
  const course = findCourse(courseSlug, { moment })
  const quiz = course && findQuiz(course.slug, quizSlug)
  if (!course || !quiz) notFound()

  const quizHref = `/learning/${course.slug}/quizzes/${quiz.slug}`
  const attempts = listQuizAttempts(quiz.slug, LEARNER_ID, { moment }).filter(
    (attempt) => attempt.submittedAt,
  )
  const attempt = attempts[attempts.length - 1]
  if (!attempt) redirect(at(quizHref, moment))

  const score = quizScore(quiz, attempt)
  const total = quiz.questions.length
  const requested = Number(param(query.question) ?? 1)
  const number = Number.isInteger(requested) && requested >= 1 && requested <= total ? requested : 1
  const question = quiz.questions[number - 1]
  const chosen = attempt.answers[number - 1]
  const right = chosen === question.correct
  const remaining = quiz.attemptsAllowed - attempts.length
  const next = nextLearnerItem(course, quiz.slug)
  const resultsHref = (n: number) => at(`${quizHref}/results`, moment, { question: String(n) })

  return (
    <>
      <Topbar
        crumbs={[
          { label: 'My learning', href: at('/learning', moment) },
          { label: course.title, href: at(`/learning/${course.slug}`, moment) },
          { label: quiz.title },
        ]}
      />
      <Page>
        <PageHeader title={quiz.title} description="Quiz results" />

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y py-4">
          <StateBadge
            tone={score.passed ? 'done' : 'neutral'}
            icon={score.passed ? CheckCircle2Icon : XCircleIcon}
          >
            {score.passed ? 'Passed' : 'Not passed'}
          </StateBadge>
          <span className="text-lg font-semibold tabular-nums">
            {score.correct} / {score.total} correct
          </span>
          <span className="text-sm text-muted-foreground">
            Attempt {attempt.number} of {quiz.attemptsAllowed}
          </span>
        </div>

        <section aria-labelledby="review-heading" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 id="review-heading" className="text-sm text-muted-foreground">
              Question {number} of {total}
            </h2>
            <div className="flex gap-1">
              <Link
                href={resultsHref(number - 1)}
                aria-label="Previous question"
                aria-disabled={number === 1}
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'icon' }),
                  number === 1 && 'pointer-events-none opacity-50',
                )}
              >
                <ChevronLeftIcon />
              </Link>
              <Link
                href={resultsHref(number + 1)}
                aria-label="Next question"
                aria-disabled={number === total}
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'icon' }),
                  number === total && 'pointer-events-none opacity-50',
                )}
              >
                <ChevronRightIcon />
              </Link>
            </div>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            {question.image && (
              <Photo image={question.image} sizes="(min-width: 1024px) 45vw, 100vw" />
            )}
            <div className="flex flex-col gap-4">
              <p className="text-xl font-semibold tracking-tight">{question.prompt}</p>
              <p className="flex items-center gap-2 font-medium">
                {right ? (
                  <CheckCircle2Icon aria-hidden className="size-5" />
                ) : (
                  <XCircleIcon aria-hidden className="size-5" />
                )}
                <span>
                  <span className="sr-only">{right ? 'Correct: ' : 'Incorrect: '}</span>
                  {chosen === null ? 'No answer' : question.choices[chosen]}
                </span>
              </p>
              {!right && (
                <p className="text-sm text-muted-foreground">
                  Correct answer: {question.choices[question.correct]}
                </p>
              )}
              {quiz.showExplanations && (
                <p className="text-muted-foreground">{question.explanation}</p>
              )}
            </div>
          </div>
        </section>

        <PageActions
          start={
            remaining > 0
              ? `${remaining === 1 ? 'One' : remaining} optional attempt${remaining === 1 ? '' : 's'} ${remaining === 1 ? 'remains' : 'remain'}.`
              : 'No attempts remain.'
          }
        >
          {remaining > 0 && (
            <Link
              href={at(quizHref, moment, { retake: '1' })}
              className={buttonVariants({ variant: 'outline', size: 'lg' })}
            >
              Retake quiz
            </Link>
          )}
          <Link
            href={
              next
                ? at(itemHref(course.slug, next), moment)
                : at(`/learning/${course.slug}`, moment)
            }
            className={buttonVariants({ size: 'lg' })}
          >
            Continue course
          </Link>
        </PageActions>
      </Page>
    </>
  )
}
