import { MessageSquareTextIcon } from 'lucide-react'
import Link from 'next/link'

import { List } from '@/components/lms/list'
import { itemHref, nameOf } from '@/components/learn/course-data'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { formatDateTime } from '@/lms/format'
import {
  attemptLabel,
  attemptScore,
  currentRubric,
  findAssignment,
  getSubmission,
  learnerItems,
  rubricTotal,
} from '@/lms/queries'
import { enrolledCourses, requireViewer } from '@/lms/viewer'

/** Feedback instructors have returned, newest first. */
export default async function FeedbackPage() {
  const viewer = await requireViewer('/feedback')
  const courses = await enrolledCourses(viewer)
  const perAssignment = await Promise.all(
    courses.flatMap((course) =>
      learnerItems(course)
        .filter((item) => item.kind === 'assignment')
        .map(async (item) => {
          const assignment = await findAssignment(course.slug, item.slug, { view: 'learning' })
          if (!assignment) return []
          const submission = await getSubmission(assignment, viewer.person.id)
          const total = rubricTotal(currentRubric(assignment).criteria)
          return Promise.all(
            submission.attempts.flatMap((attempt) => {
              const review = attempt.review
              if (!review) return []
              return [
                nameOf(review.reviewerId).then((reviewer) => ({
                  course,
                  assignment,
                  attempt,
                  review,
                  reviewer,
                  total,
                })),
              ]
            }),
          )
        }),
    ),
  )
  const entries = perAssignment.flat().sort((a, b) => b.review.at.localeCompare(a.review.at))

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
          <List>
            {entries.map(({ course, assignment, attempt, review, reviewer, total }) => {
              const href = itemHref(course.slug, { kind: 'assignment', slug: assignment.slug })
              const graded = review.outcome === 'graded'
              return (
                <li
                  key={`${assignment.slug}-${attempt.number}`}
                  className="flex flex-col gap-2 px-4 py-4"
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
                    {reviewer} · {formatDateTime(review.at)}
                  </p>
                </li>
              )
            })}
          </List>
        )}
      </Page>
    </>
  )
}
