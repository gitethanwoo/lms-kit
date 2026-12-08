import { ClockIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Notice } from '@/components/lms/notice'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, Section, SplitLayout } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AttemptViewer } from '@/components/teach/teaching/attempt-viewer'
import { allows, courseSubmissions, rubricFor } from '@/components/teach/teaching/data'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { ReviewPanel } from '@/components/teach/teaching/review-panel'
import { buttonVariants } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { formatDateTime, formatScore } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import {
  attemptScore,
  findCourse,
  findPerson,
  findSubmissionById,
  latestAttempt,
  needsReview,
  rubricTotal,
} from '@/lms/queries'
import type { Review, RubricCriterion } from '@/lms/types'
import { courseRole, requireTeacher } from '@/lms/viewer'

/**
 * 21 · Review a submission, and 27 · Return a grade. One route: what the
 * grader can do depends on where the learner's latest attempt stands.
 */
export default async function SubmissionPage({
  params,
  searchParams,
}: ScreenProps<{ submissionId: string }>) {
  const { submissionId } = await params
  const query = await searchParams
  const viewer = await requireTeacher()
  const found = await findSubmissionById(submissionId)
  if (!found) notFound()
  const { assignment, submission } = found
  if (!allows(viewer, assignment.courseSlug, 'grade')) {
    return <NoAccess crumb="Submissions" need="grade" />
  }
  const [learner, course] = await Promise.all([
    findPerson(submission.learnerId),
    findCourse(assignment.courseSlug),
  ])
  if (!learner || !course) notFound()

  const criteria = rubricFor(assignment)
  const queue = withCourse(`/teach/submissions?assignment=${assignment.slug}`, course.slug)
  const crumbs = [
    { label: 'Submissions', href: queue },
    { label: assignment.title, href: queue },
    { label: learner.name },
  ]
  const last = submission.attempts[submission.attempts.length - 1]
  const header = (
    <PageHeader
      title={
        last && last.number > 1 && needsReview(submission) ? 'Return grade' : 'Review submission'
      }
      description={`${assignment.title} · ${learner.name}`}
      status={<SubmissionStatusBadge status={submission.status} />}
    />
  )

  if (!last) {
    const canExtend = courseRole(viewer, course.slug) === 'instructor'
    return (
      <>
        <Topbar crumbs={crumbs} />
        <Page>
          {header}
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Nothing submitted yet</EmptyTitle>
              <EmptyDescription>
                {learner.firstName} hasn’t submitted {assignment.title}.
                {submission.extendedTo &&
                  ` Their deadline is extended to ${formatDateTime(submission.extendedTo)}.`}
              </EmptyDescription>
            </EmptyHeader>
            {canExtend && (
              <EmptyContent>
                <Link
                  href={withCourse(
                    `/teach/people/${learner.id}/extension?assignment=${assignment.slug}`,
                    course.slug,
                  )}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  Grant extension
                </Link>
              </EmptyContent>
            )}
          </Empty>
        </Page>
      </>
    )
  }

  const latest = latestAttempt(submission)
  const returned = param(query.returned)
  let nextHref: string | undefined
  if (returned) {
    const waiting = (await courseSubmissions(course)).filter(
      (row) =>
        row.assignment.slug === assignment.slug &&
        row.submission.id !== submission.id &&
        needsReview(row.submission),
    )
    nextHref = waiting[0] ? `/teach/submissions/${waiting[0].submission.id}` : undefined
  }

  let panel: React.ReactNode
  if (needsReview(submission)) {
    panel = (
      <ReviewPanel
        key={`${submission.id}-${latest.number}`}
        submissionId={submissionId}
        mode={latest.number === 1 ? 'review' : 'grade'}
        criteria={criteria}
        initialScores={latest.review?.scores}
        initialFeedback={latest.review?.feedback}
      />
    )
  } else if (latest.review) {
    panel = (
      <div className="flex flex-col gap-6">
        {(returned === 'graded' || returned === 'revision-requested') &&
          returned === latest.review.outcome && (
            <div className="flex flex-col gap-3">
              <Notice
                live
                tone="success"
                title={
                  returned === 'graded'
                    ? `Grade returned: ${formatScore(attemptScore(latest.review), rubricTotal(criteria))}`
                    : 'Revision requested'
                }
              >
                {returned === 'graded'
                  ? `${learner.firstName} can now read the grade and your feedback, and gets an email with both.`
                  : `${learner.firstName} can now read your feedback and send a revision, and gets an email with your feedback.`}
              </Notice>
              <div className="flex flex-wrap gap-2">
                {nextHref && (
                  <Link href={nextHref} className={buttonVariants()}>
                    Review next
                  </Link>
                )}
                <Link
                  href={withCourse(
                    `/teach/submissions?tab=returned&assignment=${assignment.slug}`,
                    course.slug,
                  )}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  Back to queue
                </Link>
              </div>
            </div>
          )}
        <ReviewResult
          review={latest.review}
          criteria={criteria}
          learnerFirstName={learner.firstName}
        />
      </div>
    )
  } else {
    panel = (
      <Notice title="Nothing to review">
        {learner.firstName} is working on {assignment.title}.
      </Notice>
    )
  }

  return (
    <>
      <Topbar crumbs={crumbs} />
      <Page width="wide">
        {header}
        <SplitLayout
          ratio="main"
          main={<AttemptViewer attempts={submission.attempts} />}
          aside={panel}
        />
      </Page>
    </>
  )
}

/** What was already sent back for the latest attempt. */
async function ReviewResult({
  review,
  criteria,
  learnerFirstName,
}: {
  review: Review
  criteria: RubricCriterion[]
  learnerFirstName: string
}) {
  const reviewer = await findPerson(review.reviewerId)
  const by = reviewer ? `${reviewer.name}, ` : ''
  const max = rubricTotal(criteria)

  if (review.outcome === 'revision-requested') {
    return (
      <div className="flex flex-col gap-6">
        <Notice tone="info" title={`Waiting for ${learnerFirstName}’s revision`}>
          Revision requested by {by}
          {formatDateTime(review.at)}.
        </Notice>
        <Section title="Feedback sent">
          <blockquote className="border-l-2 pl-4 whitespace-pre-line">{review.feedback}</blockquote>
        </Section>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <Section title="Rubric">
        <dl className="divide-y rounded-lg border">
          {criteria.map((criterion) => (
            <div key={criterion.id} className="flex justify-between gap-4 px-4 py-3 text-sm">
              <dt className="font-medium">{criterion.title}</dt>
              <dd className="tabular-nums">
                {formatScore(review.scores[criterion.id], criterion.points)}
              </dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 px-4 py-3 font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatScore(attemptScore(review), max)}</dd>
          </div>
        </dl>
      </Section>
      {review.feedback && (
        <Section title="Feedback">
          <blockquote className="border-l-2 pl-4 whitespace-pre-line">{review.feedback}</blockquote>
        </Section>
      )}
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <ClockIcon aria-hidden className="size-4" />
        Returned by {by}
        {formatDateTime(review.at)}
      </p>
    </div>
  )
}
