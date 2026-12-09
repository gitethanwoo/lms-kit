import Link from 'next/link'
import { notFound } from 'next/navigation'

import { RubricList } from '@/components/learn/assignment-details'
import { ConnectionNotice } from '@/components/learn/connection'
import { instructorOf } from '@/components/learn/course-data'
import {
  SubmissionAttachment,
  SubmissionError,
  SubmissionForm,
  SubmissionNote,
  SubmitButton,
} from '@/components/learn/submission-form'
import { FeedbackThread, threadFromAttempts } from '@/components/lms/feedback-thread'
import { Flash } from '@/components/lms/flash'
import { Notice } from '@/components/lms/notice'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, PageTitle, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDayTime, plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import {
  attemptLabel,
  attemptScore,
  currentRubric,
  effectiveDue,
  findAssignment,
  findOutlineItem,
  findPerson,
  getProgress,
  getSubmission,
  latestAttempt,
  lockReason,
  rubricTotal,
} from '@/lms/queries'
import type { Assignment, Course, Person, Submission } from '@/lms/types'
import { cn } from '@/lib/utils'
import { requireEnrollment } from '@/lms/viewer'

type ViewProps = {
  course: Course
  assignment: Assignment
  submission: Submission
  learner: Person
  instructor: Person
}

/**
 * One page for the learner's whole assignment journey: the brief and rubric
 * on the left, and a "Your work" card on the right that changes as the work
 * moves along: 16 submit, 29 offline draft, 25 handed in, 17 revise, 35 read
 * the grade. Notes and feedback collect in a thread under the card.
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
  const instructor = await instructorOf(course)
  const reviewerIds = [
    ...new Set(submission.attempts.flatMap((attempt) => attempt.review?.reviewerId ?? [])),
  ]
  const reviewers = new Map(
    await Promise.all(reviewerIds.map(async (id) => [id, await findPerson(id)] as const)),
  )
  const props: ViewProps = {
    course,
    assignment,
    submission,
    learner: viewer.person,
    instructor,
  }
  const editable =
    submission.status !== 'submitted' &&
    submission.status !== 'resubmitted' &&
    submission.status !== 'graded'
  const thread = threadFromAttempts(submission.attempts, {
    learner: viewer.person,
    reviewer: (id) => reviewers.get(id) ?? { name: 'Your instructor', initials: '?' },
  })

  const page = (
    <Page>
      <AssignmentHeader {...props} />
      {param(query.sent) && (
        <Flash
          title={
            latestAttempt(submission).number > 1 ? 'Revision handed in' : 'Assignment handed in'
          }
          description={`${instructor.name} will review your photograph.`}
          clear={['sent']}
        />
      )}
      {editable && <ConnectionNotice />}
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Brief {...props} />
        {/* On a phone the brief comes first until there is work to look at. */}
        <aside
          className={cn(
            'flex flex-col gap-4 lg:sticky lg:top-[calc(var(--topbar-height)+2rem)]',
            submission && 'max-lg:order-first',
          )}
        >
          <YourWork {...props} attemptNumber={Number(param(query.attempt)) || undefined} />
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
  )

  return (
    <>
      <Topbar crumbs={crumbs} />
      {editable ? (
        <SubmissionForm
          simulateOffline={param(query.offline) === '1'}
          storageKey={`${viewer.person.id}:${assignment.id}`}
          courseSlug={course.slug}
          assignmentSlug={assignment.slug}
          hasDraftFile={Boolean(submission.draft)}
          initialNote={submission.draft?.note}
        >
          {page}
        </SubmissionForm>
      ) : (
        page
      )}
    </>
  )
}

function AssignmentHeader({ assignment, submission, instructor }: ViewProps) {
  const due = effectiveDue(assignment, submission)
  const total = rubricTotal(currentRubric(assignment).criteria)
  return (
    <header className="flex flex-col gap-2">
      <PageTitle>{assignment.title}</PageTitle>
      <p className="text-sm text-muted-foreground">
        {instructor.name}
        {' · '}
        {due ? `Due ${formatDayTime(due)}` : 'No due date'}
        {submission.extendedTo && ' (extended)'}
        {' · '}
        {plural(total, 'point')}
      </p>
    </header>
  )
}

/** The left column: what to do and how it's marked. */
function Brief({ assignment, submission }: ViewProps) {
  const final = latestAttempt(submission)?.review
  return (
    <div className="flex min-w-0 flex-col gap-8">
      <p className="max-w-prose text-base leading-relaxed">{assignment.prompt}</p>
      <Section title="What to hand in">
        <ul className="flex flex-col gap-1">
          <li>Submit {assignment.requirement.toLowerCase()}.</li>
          <li className="text-muted-foreground">{assignment.accepts}</li>
          <li className="text-muted-foreground">
            {assignment.revisions === 'when-requested'
              ? 'Your instructor may ask for a revision.'
              : 'This assignment doesn’t take revisions.'}
          </li>
        </ul>
      </Section>
      <RubricList
        criteria={currentRubric(assignment).criteria}
        review={submission.status === 'graded' ? final : undefined}
      />
    </div>
  )
}

/** The card that follows the work: draft, handed in, revision asked for, graded. */
function YourWork(props: ViewProps & { attemptNumber?: number }) {
  const { submission } = props
  let content: React.ReactNode
  switch (submission.status) {
    case 'submitted':
    case 'resubmitted':
      content = <HandedIn {...props} />
      break
    case 'revision-requested':
      content = <Revise {...props} />
      break
    case 'graded':
      content = <Graded {...props} />
      break
    default:
      content = <Draft {...props} />
  }
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Your work</CardTitle>
        <CardAction>
          <SubmissionStatusBadge status={submission.status} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{content}</CardContent>
    </Card>
  )
}

const cardPhotoSizes = '(min-width: 1024px) 22rem, 100vw'

function Draft({ assignment, submission, instructor }: ViewProps) {
  const draft = submission.draft
  const due = effectiveDue(assignment, submission)
  return (
    <>
      {submission.status === 'missing' && due && (
        <Notice tone="warning" title={`Due ${formatDayTime(due)}`}>
          You can still hand it in. {instructor.firstName} will see it arrived late.
        </Notice>
      )}
      <SubmissionAttachment
        file={draft?.file}
        savedLabel={draft ? `Draft saved ${formatDayTime(draft.savedAt)}` : 'Draft saved'}
        sizes={cardPhotoSizes}
      />
      <SubmissionNote label={`Note for ${instructor.firstName} (optional)`} />
      <SubmissionError />
      <SubmitButton label="Hand in" />
    </>
  )
}

function HandedIn({ submission, instructor }: ViewProps) {
  const attempt = latestAttempt(submission)
  return (
    <>
      <AttemptPhoto attempt={attempt} />
      <p className="text-sm text-muted-foreground">
        {instructor.name} will review your photograph. You’ll get an email when it’s returned.
      </p>
    </>
  )
}

function Revise({ assignment, submission, instructor }: ViewProps) {
  const original = latestAttempt(submission)
  const draft = submission.draft
  if (assignment.revisions !== 'when-requested') {
    return <p className="text-sm text-muted-foreground">This assignment doesn’t take revisions.</p>
  }
  return (
    <>
      <p className="text-sm">
        {instructor.firstName} asked for a revision. Your original stays on your record.
      </p>
      <SubmissionAttachment
        file={draft?.file}
        savedLabel={draft ? `Draft saved ${formatDayTime(draft.savedAt)}` : 'Draft saved'}
        chooseLabel="Choose a new photograph"
        sizes={cardPhotoSizes}
      />
      <SubmissionError />
      <SubmitButton label="Hand in revision" />
      <div className="flex items-center gap-3 border-t pt-4">
        <Photo
          image={original.file.image}
          ratio="1/1"
          sizes="3rem"
          className="size-12 shrink-0 rounded-md"
        />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{original.file.name}</span>
          <span className="text-xs text-muted-foreground">
            {attemptLabel(original.number)} · {formatDayTime(original.submittedAt)}
          </span>
        </div>
      </div>
    </>
  )
}

function Graded({
  course,
  assignment,
  submission,
  attemptNumber,
}: ViewProps & { attemptNumber?: number }) {
  const latest = latestAttempt(submission)
  const shown = submission.attempts.find((attempt) => attempt.number === attemptNumber) ?? latest
  const final = latest.review
  const total = rubricTotal(currentRubric(assignment).criteria)
  const href = `/learning/${course.slug}/assignments/${assignment.slug}`
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-3xl font-semibold tabular-nums">
          {attemptScore(final)}
          <span className="text-lg font-normal text-muted-foreground"> / {total}</span>
        </span>
        {final && (
          <span className="text-xs text-muted-foreground">Returned {formatDayTime(final.at)}</span>
        )}
      </div>
      <AttemptPhoto attempt={shown} />
      {submission.attempts.length > 1 && (
        <nav aria-label="Attempts" className="flex gap-1">
          {submission.attempts.map((attempt) => (
            <Link
              key={attempt.number}
              href={attempt.number === latest.number ? href : `${href}?attempt=${attempt.number}`}
              aria-current={attempt.number === shown.number ? 'true' : undefined}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'sm' }),
                attempt.number === shown.number && 'bg-muted text-foreground',
              )}
            >
              {attemptLabel(attempt.number)}
            </Link>
          ))}
        </nav>
      )}
      <Link
        href={`/learning/${course.slug}`}
        className={buttonVariants({ variant: 'outline', className: 'w-full' })}
      >
        View course progress
      </Link>
    </>
  )
}

function AttemptPhoto({ attempt }: { attempt: Submission['attempts'][number] }) {
  return (
    <div className="flex flex-col gap-2">
      <Photo image={attempt.file.image} fit="contain" sizes={cardPhotoSizes} />
      <div className="flex flex-col">
        <span className="truncate text-sm font-medium">{attempt.file.name}</span>
        <span className="text-xs text-muted-foreground">
          {attemptLabel(attempt.number)} · Handed in {formatDayTime(attempt.submittedAt)}
        </span>
      </div>
    </div>
  )
}
