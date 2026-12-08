import { CheckCircle2Icon, QuoteIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AssignmentDetails, RubricList } from '@/components/learn/assignment-details'
import { AttachmentSlot } from '@/components/learn/attachment-slot'
import {
  ConnectionNotice,
  ConnectionProvider,
  DraftStatus,
  SubmitOrRetry,
} from '@/components/learn/connection'
import { at, LEARNER_ID } from '@/components/learn/course-data'
import { Notice } from '@/components/lms/notice'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageActions, PageHeader, Section, SplitLayout } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import type { Moment } from '@/lms/demo/moments'
import { formatDayTime, formatTime } from '@/lms/format'
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import {
  attemptLabel,
  attemptScore,
  currentRubric,
  findAssignment,
  findCourse,
  findOutlineItem,
  getPerson,
  getPersona,
  getSubmission,
  latestAttempt,
  rubricTotal,
} from '@/lms/queries'
import type { Assignment, Course, Submission } from '@/lms/types'

type ViewProps = { course: Course; assignment: Assignment; submission: Submission; moment: Moment }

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
  const moment = await momentFrom(searchParams, 'drafting')
  const course = findCourse(courseSlug, { moment })
  const item = course && findOutlineItem(course, assignmentSlug)
  const assignment = course && findAssignment(course.slug, assignmentSlug)
  if (!course || !assignment || !item || item.state !== 'published') notFound()

  const submission = getSubmission(assignment.slug, LEARNER_ID, { moment })
  const props = { course, assignment, submission, moment }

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
      <Topbar
        crumbs={[
          { label: 'Assignments', href: at('/assignments', moment) },
          { label: course.title, href: at(`/learning/${course.slug}`, moment) },
          { label: assignment.title },
        ]}
      />
      {view}
    </>
  )
}

function Draft({
  course,
  assignment,
  submission,
  simulateOffline,
}: ViewProps & { simulateOffline: boolean }) {
  const instructor = getPerson(course.instructorId)
  const draft = submission.draft

  return (
    <ConnectionProvider simulateOffline={simulateOffline}>
      <Page>
        <PageHeader title={assignment.title} description={assignment.prompt}>
          <ConnectionNotice />
        </PageHeader>
        <SplitLayout
          ratio="main"
          main={
            <div className="flex flex-col gap-6">
              <Section title="Your attachment">
                <AttachmentSlot
                  file={draft?.file}
                  caption={draft && <DraftStatus savedLabel="Draft saved" />}
                />
              </Section>
              <Field>
                <FieldLabel htmlFor="note">Note for {instructor.firstName} (optional)</FieldLabel>
                <Textarea id="note" name="note" rows={3} defaultValue={draft?.note} />
              </Field>
            </div>
          }
          aside={<AssignmentDetails assignment={assignment} extendedTo={submission.extendedTo} />}
        />
        <PageActions start={draft ? `Draft saved ${formatDayTime(draft.savedAt)}` : undefined}>
          <SubmitOrRetry
            submitLabel="Submit assignment"
            submitHref={at(`/learning/${course.slug}/assignments/${assignment.slug}`, 'submitted')}
          />
        </PageActions>
      </Page>
    </ConnectionProvider>
  )
}

function Receipt({ course, assignment, submission, moment }: ViewProps) {
  const learner = getPersona('learner')
  const instructor = getPerson(course.instructorId)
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
              href={at('/assignments', moment)}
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

function FeedbackQuote({ reviewerId, feedback }: { reviewerId: string; feedback: string }) {
  return (
    <Section title={`Feedback from ${getPerson(reviewerId).name}`}>
      <blockquote className="flex gap-3 rounded-lg bg-muted px-4 py-3 text-base">
        <QuoteIcon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
        <p>{feedback}</p>
      </blockquote>
    </Section>
  )
}

function Revise({ course, assignment, submission }: ViewProps) {
  const original = latestAttempt(submission)
  const review = original.review

  return (
    <Page>
      <PageHeader
        title={`Revise ${assignment.title}`}
        status={<SubmissionStatusBadge status={submission.status} />}
        description={assignment.prompt}
      />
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
          <AttachmentSlot
            file={submission.draft?.file}
            caption={submission.draft && `Draft saved ${formatTime(submission.draft.savedAt)}`}
            sizes="(min-width: 1024px) 45vw, 100vw"
          />
        </Section>
      </div>
      <PageActions
        start={`${getPerson(course.instructorId).name} will review your revision. Your original stays on your record.`}
      >
        <Link
          href={at(`/learning/${course.slug}/assignments/${assignment.slug}`, 'resubmitted')}
          className={buttonVariants({ size: 'lg' })}
        >
          Submit revision
        </Link>
      </PageActions>
    </Page>
  )
}

function Feedback({
  course,
  assignment,
  submission,
  moment,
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
                  href={viewingEarlier ? at(href, moment) : at(href, moment, { attempt: '1' })}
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
        <Link
          href={at(`/learning/${course.slug}`, moment)}
          className={buttonVariants({ size: 'lg' })}
        >
          View course progress
        </Link>
      </PageActions>
    </Page>
  )
}
