import { notFound } from 'next/navigation'

import RosterPage from '@/app/(frontend)/teach/people/page'
import { RouteDialog } from '@/components/lms/route-dialog'
import { courseAssignments, teachingWorkspace } from '@/components/teach/teaching/data'
import { ExtensionForm } from '@/components/teach/teaching/extension-form'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { UrlSelect } from '@/components/teach/teaching/url-select'
import { formatDateTime, formatTime, plural, submissionStatusLabels } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { getSubmission, listRoster } from '@/lms/queries'
import { timeZone } from '@/lms/time'

/** "2026-12-11" for an instant, on the app's clock. */
function wallDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone })
}

/** A YYYY-MM-DD day plus some days. */
function addDays(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** 28 · Grant an extension to one learner, as a dialog over the roster. */
export default async function ExtensionPage({
  params,
  searchParams,
}: ScreenProps<{ learner: string }>) {
  const { learner: learnerId } = await params
  const query = await searchParams
  const onRoster = async (slug: string) =>
    (await listRoster(slug)).find((row) => row.learnerId === learnerId && row.person)
  const { course } = await teachingWorkspace(param(query.course), 'instruct', async (candidate) =>
    Boolean(await onRoster(candidate.slug)),
  )
  if (!course) return <NoAccess crumb="People" need="instruct" />

  const enrollment = await onRoster(course.slug)
  const assignments = await courseAssignments(course)
  const assignment =
    assignments.find((item) => item.slug === param(query.assignment)) ?? assignments[0]
  if (!enrollment?.person || !assignment) notFound()

  const learner = enrollment.person
  const submissions = await Promise.all(assignments.map((item) => getSubmission(item, learner.id)))
  const submission = submissions[assignments.indexOf(assignment)]
  const otherExtensions = submissions.filter(
    (other) => other.extendedTo && other.assignmentId !== assignment.id,
  ).length
  const rosterHref = withCourse('/teach/people', course.slug)
  const dueDay = assignment.dueAt ? wallDay(assignment.dueAt) : wallDay(new Date().toISOString())

  const status =
    submission.status === 'not-started' || submission.status === 'draft'
      ? `${learner.firstName} hasn’t handed it in yet`
      : `${submissionStatusLabels[submission.status]} so far`
  const due = assignment.dueAt
    ? `Due ${formatDateTime(assignment.dueAt)} for the class`
    : 'No due date'

  return (
    <>
      <RosterPage
        searchParams={Promise.resolve({ course: course.slug })}
        params={Promise.resolve({})}
      />
      <RouteDialog
        closeHref={rosterHref}
        title={`${submission.extendedTo ? 'Change' : 'Grant'} ${learner.firstName}’s extension`}
        description={
          <>
            {assignment.title} · {due}. {status}
            {otherExtensions > 0 && `; ${plural(otherExtensions, 'other extension')} this course`}.
          </>
        }
      >
        {assignments.length > 1 && (
          <UrlSelect
            name="assignment"
            label="Assignment"
            value={assignment.slug}
            options={assignments.map((item) => ({ value: item.slug, label: item.title }))}
          />
        )}
        <ExtensionForm
          key={assignment.id}
          courseSlug={course.slug}
          learnerId={learner.id}
          assignmentId={assignment.id}
          learnerFirstName={learner.firstName}
          courseDeadlineDay={dueDay}
          deadlineTime={assignment.dueAt ? formatTime(assignment.dueAt) : '11:59 PM'}
          initialDay={submission.extendedTo ? wallDay(submission.extendedTo) : addDays(dueDay, 3)}
          initialReason={submission.extensionReason ?? ''}
          extended={Boolean(submission.extendedTo)}
          backHref={rosterHref}
        />
      </RouteDialog>
    </>
  )
}
