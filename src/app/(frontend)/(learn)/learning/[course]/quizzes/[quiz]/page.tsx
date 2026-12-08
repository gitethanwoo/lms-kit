import { notFound, redirect } from 'next/navigation'

import { at, LEARNER_ID } from '@/components/learn/course-data'
import { QuizRunner } from '@/components/learn/quiz-runner'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import { findCourse, findOutlineItem, findQuiz, listQuizAttempts } from '@/lms/queries'

/** 15 · Take a quiz, resuming a saved attempt. */
export default async function QuizPage({
  params,
  searchParams,
}: ScreenProps<{ course: string; quiz: string }>) {
  const { course: courseSlug, quiz: quizSlug } = await params
  const query = await searchParams
  const moment = await momentFrom(searchParams, 'quiz')
  const course = findCourse(courseSlug, { moment })
  const item = course && findOutlineItem(course, quizSlug)
  const quiz = course && findQuiz(course.slug, quizSlug)
  if (!course || !quiz || !item || item.state !== 'published') notFound()

  const resultsHref = at(`/learning/${course.slug}/quizzes/${quiz.slug}/results`, moment)
  const attempts = listQuizAttempts(quiz.slug, LEARNER_ID, { moment })
  const latest = attempts[attempts.length - 1]
  const retake = param(query.retake) === '1' && attempts.length < quiz.attemptsAllowed

  // A finished attempt shows its results unless the learner chose to retake.
  if (latest?.submittedAt && !retake) redirect(resultsHref)

  const resuming = latest && !latest.submittedAt && !retake
  const attemptNumber = resuming ? latest.number : attempts.length + 1
  const initialAnswers = resuming ? latest.answers : quiz.questions.map(() => null)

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
        <PageHeader title={quiz.title} />
        <QuizRunner
          questions={quiz.questions}
          initialAnswers={initialAnswers}
          attemptNumber={attemptNumber}
          attemptsAllowed={quiz.attemptsAllowed}
          restored={param(query.restored) === '1' && Boolean(resuming)}
          resultsHref={at(resultsHref, 'quiz-done')}
        />
      </Page>
    </>
  )
}
