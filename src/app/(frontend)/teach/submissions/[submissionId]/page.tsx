import { ChevronLeftIcon, ChevronRightIcon, ClockIcon, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { FeedbackThread, threadFromAttempts } from '@/components/lms/feedback-thread'
import { Flash } from '@/components/lms/flash'
import { Notice } from '@/components/lms/notice'
import { PersonAvatar } from '@/components/lms/person-avatar'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageTitle, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AttemptViewer } from '@/components/teach/teaching/attempt-viewer'
import { allows, courseSubmissions, rubricFor } from '@/components/teach/teaching/data'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { ReviewPanel } from '@/components/teach/teaching/review-panel'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
  attemptLabel,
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
 * grader can do depends on where the learner's latest attempt stands. The
 * header steps between everyone who handed the assignment in; notes and
 * feedback collect in a thread beside the grade.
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
  // Everyone who handed this assignment in, in name order, to step through.
  const handedIn = (await courseSubmissions(course))
    .filter((row) => row.assignment.slug === assignment.slug && row.submission.attempts.length > 0)
    .sort((a, b) => a.learner.name.localeCompare(b.learner.name))
  const position = handedIn.findIndex((row) => row.submission.id === submission.id)
  const stepTo = (offset: number) => {
    const row = handedIn[position + offset]
    return row?.submission.id ? `/teach/submissions/${row.submission.id}` : undefined
  }
  const header = (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 items-center gap-3">
        <PersonAvatar person={learner} size="lg" />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <PageTitle>{learner.name}</PageTitle>
            <SubmissionStatusBadge status={submission.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {assignment.title}
            {last &&
              ` · ${attemptLabel(last.number)} · Handed in ${formatDateTime(last.submittedAt)}`}
          </p>
        </div>
      </div>
      {position >= 0 && handedIn.length > 1 && (
        <nav aria-label="Learners" className="flex items-center gap-1">
          <StepLink href={stepTo(-1)} label="Previous learner" icon={ChevronLeftIcon} />
          <span className="px-2 text-sm text-muted-foreground tabular-nums">
            {position + 1} of {handedIn.length}
          </span>
          <StepLink href={stepTo(1)} label="Next learner" icon={ChevronRightIcon} />
        </nav>
      )}
    </header>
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
  const reviewerIds = [
    ...new Set(submission.attempts.flatMap((attempt) => attempt.review?.reviewerId ?? [])),
  ]
  const reviewers = new Map(
    await Promise.all(reviewerIds.map(async (id) => [id, await findPerson(id)] as const)),
  )
  const thread = threadFromAttempts(submission.attempts, {
    learner,
    reviewer: (id) => reviewers.get(id) ?? { name: 'Former teacher', initials: '?' },
  })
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
              <Flash
                title={
                  returned === 'graded'
                    ? `Grade returned: ${formatScore(attemptScore(latest.review), rubricTotal(criteria))}`
                    : 'Revision requested'
                }
                description={
                  returned === 'graded'
                    ? `${learner.firstName} gets an email with the grade and your feedback.`
                    : `${learner.firstName} gets an email with your feedback.`
                }
              />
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
      <Page>
        {header}
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <AttemptViewer attempts={submission.attempts} />
          <aside className="flex flex-col gap-4 lg:sticky lg:top-[calc(var(--topbar-height)+2rem)]">
            <Card size="sm">
              <CardContent>{panel}</CardContent>
            </Card>
            {thread.length > 0 && (
              <Card size="sm">
                <CardHeader>
                  <CardTitle>Comments</CardTitle>
                </CardHeader>
                <CardContent>
                  <FeedbackThread entries={thread} />
                </CardContent>
              </Card>
            )}
          </aside>
        </div>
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
          {formatDateTime(review.at)}. Your feedback is in the comments.
        </Notice>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Section title="Grade">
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
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <ClockIcon aria-hidden className="size-4" />
        Returned by {by}
        {formatDateTime(review.at)}
      </p>
    </div>
  )
}

function StepLink({ href, label, icon: Icon }: { href?: string; label: string; icon: LucideIcon }) {
  if (!href) {
    return (
      <Button variant="ghost" size="icon" disabled aria-label={label}>
        <Icon />
      </Button>
    )
  }
  return (
    <Link
      href={href}
      aria-label={label}
      className={buttonVariants({ variant: 'ghost', size: 'icon' })}
    >
      <Icon />
    </Link>
  )
}
