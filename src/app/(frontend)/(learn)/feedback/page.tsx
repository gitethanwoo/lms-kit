import { MessageSquareTextIcon } from 'lucide-react'
import Link from 'next/link'

import { at, enrolledCourses, itemHref, LEARNER_ID } from '@/components/learn/course-data'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { formatDateTime } from '@/lms/format'
import { momentFrom, type ScreenProps } from '@/lms/page-props'
import {
  attemptLabel,
  attemptScore,
  currentRubric,
  getAssignment,
  getPerson,
  getSubmission,
  learnerItems,
  rubricTotal,
} from '@/lms/queries'

/** Feedback instructors have returned, newest first. */
export default async function FeedbackPage({ searchParams }: ScreenProps) {
  const moment = await momentFrom(searchParams, 'watching')
  const entries = enrolledCourses(moment)
    .flatMap((course) =>
      learnerItems(course)
        .filter((item) => item.kind === 'assignment')
        .flatMap((item) => {
          const assignment = getAssignment(course.slug, item.slug)
          const submission = getSubmission(item.slug, LEARNER_ID, { moment })
          const total = rubricTotal(currentRubric(assignment).criteria)
          return submission.attempts.flatMap((attempt) =>
            attempt.review ? [{ course, assignment, attempt, review: attempt.review, total }] : [],
          )
        }),
    )
    .sort((a, b) => b.review.at.localeCompare(a.review.at))

  return (
    <>
      <Topbar crumbs={[{ label: 'Feedback' }]} />
      <Page>
        <PageHeader title="Feedback" />
        {entries.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageSquareTextIcon />
              </EmptyMedia>
              <EmptyTitle>No feedback yet</EmptyTitle>
              <EmptyDescription>
                Feedback appears here when an instructor reviews your work.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col divide-y border-y">
            {entries.map(({ course, assignment, attempt, review, total }) => {
              const href = at(
                itemHref(course.slug, { kind: 'assignment', slug: assignment.slug }),
                moment,
              )
              const graded = review.outcome === 'graded'
              return (
                <li
                  key={`${assignment.slug}-${attempt.number}`}
                  className="flex flex-col gap-2 py-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link href={href} className="font-medium hover:underline">
                      {assignment.title}
                    </Link>
                    <span className="text-sm text-muted-foreground">
                      {course.title} · {attemptLabel(attempt.number)}
                    </span>
                    <StateBadge tone={graded ? 'done' : 'attention'}>
                      {graded
                        ? `Graded · ${attemptScore(review)} / ${total}`
                        : 'Revision requested'}
                    </StateBadge>
                  </div>
                  <p>“{review.feedback}”</p>
                  <p className="text-sm text-muted-foreground">
                    {getPerson(review.reviewerId).name} · {formatDateTime(review.at)}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </Page>
    </>
  )
}
