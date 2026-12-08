import { ClockIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Notice } from '@/components/lms/notice'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, Section, SplitLayout } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AttemptViewer } from '@/components/teach/teaching/attempt-viewer'
import {
  demoReviewFor,
  findSubmissionRow,
  rubricFor,
  teachingCourse,
  withMoment,
} from '@/components/teach/teaching/data'
import { ReviewPanel } from '@/components/teach/teaching/review-panel'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { formatDateTime, formatScore } from '@/lms/format'
import { momentFrom, type ScreenProps } from '@/lms/page-props'
import { attemptScore, getPerson, latestAttempt } from '@/lms/queries'
import type { Review, RubricCriterion } from '@/lms/types'

/**
 * 21 · Review a submission, and 27 · Return a grade. One route: what the
 * grader can do depends on where the learner's latest attempt stands.
 */
export default async function SubmissionPage({ params, searchParams }: ScreenProps<{ submissionId: string }>) {
  const { submissionId } = await params
  const moment = await momentFrom(searchParams)
  const course = teachingCourse(moment)
  const row = findSubmissionRow(course, submissionId, moment)
  if (!row) notFound()

  const { assignment, learner, submission } = row
  const criteria = rubricFor(assignment)
  const queue = withMoment(`/teach/submissions?assignment=${assignment.slug}`, moment)
  const crumbs = [
    { label: 'Submissions', href: queue },
    { label: assignment.title, href: queue },
    { label: learner.name },
  ]
  const last = submission.attempts[submission.attempts.length - 1]
  const header = (
    <PageHeader
      title={last && last.number > 1 && !last.review ? 'Return grade' : 'Review submission'}
      description={`${assignment.title} · ${learner.name}`}
      status={<SubmissionStatusBadge status={submission.status} />}
    />
  )

  if (submission.attempts.length === 0) {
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
                {submission.extendedTo && ` Their deadline is extended to ${formatDateTime(submission.extendedTo)}.`}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link
                href={`/teach/people/${learner.id}/extension?assignment=${assignment.slug}`}
                className={buttonVariants({ variant: 'outline' })}
              >
                Grant extension
              </Link>
            </EmptyContent>
          </Empty>
        </Page>
      </>
    )
  }

  const latest = latestAttempt(submission)
  const learnerView = (point: 'revision-requested' | 'graded') =>
    `/learning/${course.slug}/assignments/${assignment.slug}?moment=${point}`
  const next = {
    'revision-requested': {
      queue: withMoment(`/teach/submissions?tab=returned&assignment=${assignment.slug}`, 'revision-requested'),
      learner: learnerView('revision-requested'),
    },
    graded: {
      queue: withMoment(`/teach/submissions?tab=returned&assignment=${assignment.slug}`, 'graded'),
      learner: learnerView('graded'),
    },
  }

  let panel: React.ReactNode
  if (latest.review) {
    panel = <ReviewResult review={latest.review} criteria={criteria} learnerFirstName={learner.firstName} />
  } else {
    const prefill = demoReviewFor(submission, latest.number)
    panel = (
      <ReviewPanel
        mode={latest.number === 1 ? 'review' : 'grade'}
        criteria={criteria}
        initialScores={latest.number === 1 ? {} : prefill?.scores}
        initialFeedback={prefill?.feedback}
        learnerFirstName={learner.firstName}
        next={next}
      />
    )
  }

  return (
    <>
      <Topbar crumbs={crumbs} />
      <Page width="wide">
        {header}
        <SplitLayout ratio="main" main={<AttemptViewer attempts={submission.attempts} />} aside={panel} />
      </Page>
    </>
  )
}

/** What was already sent back for the latest attempt. */
function ReviewResult({
  review,
  criteria,
  learnerFirstName,
}: {
  review: Review
  criteria: RubricCriterion[]
  learnerFirstName: string
}) {
  const reviewer = getPerson(review.reviewerId)
  const max = criteria.reduce((sum, criterion) => sum + criterion.points, 0)

  if (review.outcome === 'revision-requested') {
    return (
      <div className="flex flex-col gap-6">
        <Notice tone="info" title={`Waiting for ${learnerFirstName}’s revision`}>
          Revision requested by {reviewer.name}, {formatDateTime(review.at)}.
        </Notice>
        <Section title="Feedback sent">
          <blockquote className="border-l-2 pl-4">{review.feedback}</blockquote>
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
              <dd className="tabular-nums">{formatScore(review.scores[criterion.id], criterion.points)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 px-4 py-3 font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatScore(attemptScore(review), max)}</dd>
          </div>
        </dl>
      </Section>
      <Section title="Feedback">
        <blockquote className="border-l-2 pl-4">{review.feedback}</blockquote>
      </Section>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <ClockIcon aria-hidden className="size-4" />
        Returned by {reviewer.name}, {formatDateTime(review.at)}
      </p>
    </div>
  )
}
