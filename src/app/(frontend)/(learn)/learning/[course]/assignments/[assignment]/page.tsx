import { CheckCircle2Icon, QuoteIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AssignmentDetails, RubricList } from '@/components/learn/assignment-details'
import { ConnectionNotice } from '@/components/learn/connection'
import { instructorOf, nameOf } from '@/components/learn/course-data'
import {
  SubmissionAttachment,
  SubmissionError,
  SubmissionForm,
  SubmissionNote,
  SubmitButton,
} from '@/components/learn/submission-form'
import { Notice } from '@/components/lms/notice'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageActions, PageHeader, Section, SplitLayout } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { formatDayTime, formatTime } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import {
  attemptLabel,
  attemptScore,
  currentRubric,
  effectiveDue,
  findAssignment,
  findOutlineItem,
  getProgress,
  getSubmission,
  latestAttempt,
  lockReason,
  rubricTotal,
} from '@/lms/queries'
import type { Assignment, Course, Person, Submission } from '@/lms/types'
import { requireEnrollment } from '@/lms/viewer'

type ViewProps = {
  course: Course
  assignment: Assignment
  submission: Submission
  learner: Person
  instructor: Person
}

/**
 * One route for the learner's whole assignment journey; the submission's
 * status picks the view: 16 submit, 29 offline draft, 25 receipt,
 * 17 revise, 35 read the grade.
 */
export default async function AssignmentPage({
  params,
  searchParams,
}: ScreenProps<{ course: string; assignment: string }>) {
  const { course: courseSlug, assignment: assignmentSlug } = await params
  const query = await searchParams
  const { viewer, course } = await requireEnrollment(courseSlug)
  const item = course && findOutlineItem(course, assignmentSlug)
  if (!course || !item || item.kind !== 'assignment' || item.state !== 'published') notFound()
  const assignment = await findAssignment(course.slug, item.slug, { view: 'learning' })
  if (!assignment) notFound()

  const crumbs = [
    { label: 'Assignments', href: '/assignments' },
    { label: course.title, href: `/learning/${course.slug}` },
    { label: assignment.title },
  ]
  const progress = await getProgress(viewer.person.id, course.slug)
  const locked = lockReason(course, item, progress)
  if (locked) {
    return (
      <>
        <Topbar crumbs={crumbs} />
        <Page>
          <PageHeader title={assignment.title} />
          <Notice tone="info" title={`${assignment.title} is locked`}>
            {locked}
          </Notice>
        </Page>
      </>
    )
  }

  const submission = await getSubmission(assignment, viewer.person.id)
  const props: ViewProps = {
    course,
    assignment,
    submission,
    learner: viewer.person,
    instructor: await instructorOf(course),
  }

  let view: React.ReactNode
  switch (submission.status) {
    case 'submitted':
    case 'resubmitted':
      view = <Receipt {...props} />
      break
    case 'revision-requested':
      view = <Revise {...props} />
      break
    case 'graded':
      view = <Feedback {...props} attemptNumber={Number(param(query.attempt)) || undefined} />
      break
    default:
      view = <Draft {...props} simulateOffline={param(query.offline) === '1'} />
  }

  return (
    <>
      <Topbar crumbs={crumbs} />
      {view}
    </>
  )
}

/** Where unsent work for this assignment is kept on this device. */
function storageKey({ learner, assignment }: ViewProps) {
  return `${learner.id}:${assignment.id}`
}

function Draft({ simulateOffline, ...props }: ViewProps & { simulateOffline: boolean }) {
  const { course, assignment, submission, instructor } = props
  const draft = submission.draft
  const due = effectiveDue(assignment, submission)

  return (
    <SubmissionForm
      simulateOffline={simulateOffline}
      storageKey={storageKey(props)}
      courseSlug={course.slug}
      assignmentSlug={assignment.slug}
      hasDraftFile={Boolean(draft)}
      initialNote={draft?.note}
    >
      <Page>
        <PageHeader title={assignment.title} description={assignment.prompt}>
          <ConnectionNotice />
          {submission.status === 'missing' && due && (
            <Notice tone="warning" title={`This was due ${formatDayTime(due)}`}>
              You can still submit. {instructor.firstName} will see that it arrived late.
            </Notice>
          )}
        </PageHeader>
        <SplitLayout
          ratio="main"
          main={
            <div className="flex flex-col gap-6">
              <Section title="Your attachment">
                <SubmissionAttachment file={draft?.file} savedLabel="Draft saved" />
              </Section>
              <SubmissionNote label={`Note for ${instructor.firstName} (optional)`} />
            </div>
          }
          aside={<AssignmentDetails assignment={assignment} extendedTo={submission.extendedTo} />}
        />
        <SubmissionError />
        <PageActions start={draft ? `Draft saved ${formatDayTime(draft.savedAt)}` : undefined}>
          <SubmitButton label="Submit assignment" />
        </PageActions>
      </Page>
    </SubmissionForm>
  )
}

function Receipt({ assignment, submission, learner, instructor }: ViewProps) {
  const attempt = latestAttempt(submission)
  const revision = attempt.number > 1

  return (
    <Page>
      <PageHeader
        title={revision ? 'Revision submitted' : 'Assignment submitted'}
        description={`${assignment.title} · ${learner.name}`}
      >
        <Notice tone="success" title="Your photograph has been received." live />
      </PageHeader>
      <SplitLayout
        ratio="main"
        main={
          <Photo
            image={attempt.file.image}
            fit="contain"
            priority
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
        }
        aside={
          <div className="flex flex-col gap-6">
            <dl className="flex flex-col divide-y border-y">
              <ReceiptRow label="File" value={attempt.file.name} />
              <ReceiptRow label="Attempt" value={attemptLabel(attempt.number)} />
              <ReceiptRow label="Submitted" value={formatDayTime(attempt.submittedAt)} />
              <ReceiptRow
                label="Status"
                value={<SubmissionStatusBadge status={submission.status} />}
              />
            </dl>
            <p className="text-muted-foreground">{instructor.name} will review your photograph.</p>
            <Link
              href="/assignments"
              className={buttonVariants({ variant: 'outline', size: 'lg', className: 'w-fit' })}
            >
              Back to assignments
            </Link>
          </div>
        }
      />
    </Page>
  )
}

function ReceiptRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}

async function FeedbackQuote({ reviewerId, feedback }: { reviewerId: string; feedback: string }) {
  return (
    <Section title={`Feedback from ${await nameOf(reviewerId)}`}>
      <blockquote className="flex gap-3 rounded-lg bg-muted px-4 py-3 text-base">
        <QuoteIcon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
        <p>{feedback}</p>
      </blockquote>
    </Section>
  )
}

function Revise(props: ViewProps) {
  const { course, assignment, submission, instructor } = props
  const original = latestAttempt(submission)
  const review = original.review
  const draft = submission.draft
  const canRevise = assignment.revisions === 'when-requested'

  return (
    <SubmissionForm
      storageKey={storageKey(props)}
      courseSlug={course.slug}
      assignmentSlug={assignment.slug}
      hasDraftFile={Boolean(draft)}
      initialNote={draft?.note}
    >
      <Page>
        <PageHeader
          title={`Revise ${assignment.title}`}
          status={<SubmissionStatusBadge status={submission.status} />}
          description={assignment.prompt}
        >
          <ConnectionNotice />
        </PageHeader>
        {review && <FeedbackQuote reviewerId={review.reviewerId} feedback={review.feedback} />}
        <div className="grid gap-8 lg:grid-cols-2">
          <Section title="Original submission">
            <div className="flex flex-col gap-3">
              <Photo
                image={original.file.image}
                fit="contain"
                sizes="(min-width: 1024px) 45vw, 100vw"
              />
              <div className="flex flex-col">
                <span className="font-medium">{original.file.name}</span>
                <span className="text-sm text-muted-foreground">
                  Submitted {formatDayTime(original.submittedAt)}
                </span>
              </div>
            </div>
          </Section>
          <Section title="Your revision">
            {canRevise ? (
              <SubmissionAttachment
                file={draft?.file}
                savedLabel={draft ? `Draft saved ${formatTime(draft.savedAt)}` : 'Draft saved'}
                sizes="(min-width: 1024px) 45vw, 100vw"
              />
            ) : (
              <p className="text-muted-foreground">This assignment doesn’t take revisions.</p>
            )}
          </Section>
        </div>
        <SubmissionError />
        {canRevise && (
          <PageActions
            start={`${instructor.name} will review your revision. Your original stays on your record.`}
          >
            <SubmitButton label="Submit revision" />
          </PageActions>
        )}
      </Page>
    </SubmissionForm>
  )
}

function Feedback({
  course,
  assignment,
  submission,
  attemptNumber,
}: ViewProps & { attemptNumber?: number }) {
  const latest = latestAttempt(submission)
  const shown = submission.attempts.find((attempt) => attempt.number === attemptNumber) ?? latest
  const viewingEarlier = shown.number !== latest.number
  const criteria = currentRubric(assignment).criteria
  const final = latest.review
  const total = rubricTotal(criteria)
  const href = `/learning/${course.slug}/assignments/${assignment.slug}`

  return (
    <Page>
      <PageHeader
        title={`${assignment.title} feedback`}
        description={
          viewingEarlier ? `${attemptLabel(shown.number)} · ${shown.file.name}` : undefined
        }
      />
      <div className="flex flex-wrap items-center gap-4 border-y py-4">
        <span className="text-3xl font-semibold tabular-nums">
          {attemptScore(final)} / {total}
        </span>
        <SubmissionStatusBadge status={submission.status} />
        {final && (
          <span className="text-sm text-muted-foreground">Returned {formatDayTime(final.at)}</span>
        )}
      </div>
      <SplitLayout
        ratio="main"
        main={
          <div className="flex flex-col gap-3">
            <Photo
              image={shown.file.image}
              fit="contain"
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
            />
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-col">
                <span className="font-medium">{shown.file.name}</span>
                <span className="text-sm text-muted-foreground">{attemptLabel(shown.number)}</span>
              </div>
              {submission.attempts.length > 1 && (
                <Link
                  href={viewingEarlier ? href : `${href}?attempt=1`}
                  className={buttonVariants({ variant: 'link', className: 'px-0' })}
                >
                  {viewingEarlier ? 'View final submission' : 'View first submission'}
                </Link>
              )}
            </div>
          </div>
        }
        aside={
          <div className="flex flex-col gap-8">
            {shown.review && (
              <FeedbackQuote
                reviewerId={shown.review.reviewerId}
                feedback={shown.review.feedback}
              />
            )}
            {viewingEarlier ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2Icon aria-hidden className="size-4" />
                Revision requested, not scored
              </p>
            ) : (
              <RubricList criteria={criteria} review={final} />
            )}
          </div>
        }
      />
      <PageActions>
        <Link href={`/learning/${course.slug}`} className={buttonVariants({ size: 'lg' })}>
          View course progress
        </Link>
      </PageActions>
    </Page>
  )
}
