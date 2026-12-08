import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { openQuestions } from '@/components/learn/course-data'
import { QuizRunner } from '@/components/learn/quiz-runner'
import { Notice } from '@/components/lms/notice'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { param, type ScreenProps } from '@/lms/page-props'
import { findOutlineItem, findQuiz, getProgress, listQuizAttempts, lockReason } from '@/lms/queries'
import { requireEnrollment } from '@/lms/viewer'

/** 15 · Take a quiz, resuming a saved attempt. */
export default async function QuizPage({
  params,
  searchParams,
}: ScreenProps<{ course: string; quiz: string }>) {
  const { course: courseSlug, quiz: quizSlug } = await params
  const query = await searchParams
  const { viewer, course } = await requireEnrollment(courseSlug)
  const item = course && findOutlineItem(course, quizSlug)
  if (!course || !item || item.kind !== 'quiz' || item.state !== 'published') notFound()
  const quiz = await findQuiz(course.slug, item.slug, { view: 'learning' })
  if (!quiz) notFound()

  const crumbs = [
    { label: 'My learning', href: '/learning' },
    { label: course.title, href: `/learning/${course.slug}` },
    { label: quiz.title },
  ]
  const progress = await getProgress(viewer.person.id, course.slug)
  const locked = lockReason(course, item, progress)
  if (locked) {
    return (
      <>
        <Topbar crumbs={crumbs} />
        <Page>
          <PageHeader title={quiz.title} />
          <Notice tone="info" title={`${quiz.title} is locked`}>
            {locked}
          </Notice>
          <Link
            href={`/learning/${course.slug}`}
            className={buttonVariants({ className: 'w-fit' })}
          >
            Back to course
          </Link>
        </Page>
      </>
    )
  }

  const resultsHref = `/learning/${course.slug}/quizzes/${quiz.slug}/results`
  const attempts = await listQuizAttempts(quiz, viewer.person.id)
  const latest = attempts[attempts.length - 1]
  const resuming = latest && !latest.submittedAt ? latest : undefined
  const retake = param(query.retake) === '1' && attempts.length < quiz.attemptsAllowed

  // A finished attempt shows its results unless the learner chose to retake.
  if (latest?.submittedAt && !retake) redirect(resultsHref)

  const attemptNumber = resuming ? resuming.number : attempts.length + 1
  const initialAnswers = quiz.questions.map((_, index) => resuming?.answers[index] ?? null)

  return (
    <>
      <Topbar crumbs={crumbs} />
      <Page>
        <PageHeader title={quiz.title} />
        {quiz.questions.length === 0 ? (
          <p className="text-muted-foreground">This quiz has no questions yet.</p>
        ) : (
          <QuizRunner
            courseSlug={course.slug}
            quizSlug={quiz.slug}
            questions={openQuestions(quiz.questions)}
            initialAnswers={initialAnswers}
            attemptNumber={attemptNumber}
            attemptsAllowed={quiz.attemptsAllowed}
            restored={param(query.restored) === '1' && Boolean(resuming)}
          />
        )}
      </Page>
    </>
  )
}
