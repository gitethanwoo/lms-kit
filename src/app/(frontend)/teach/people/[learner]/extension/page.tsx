import { notFound } from 'next/navigation'

import { Page, PageHeader, SplitLayout } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { courseAssignments, teachingWorkspace } from '@/components/teach/teaching/data'
import { ExtensionForm } from '@/components/teach/teaching/extension-form'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { UrlSelect } from '@/components/teach/teaching/url-select'
import { formatDateTime, formatDayTime, formatTime, submissionStatusLabels } from '@/lms/format'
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

/** 28 · Grant an extension to one learner. */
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

  return (
    <>
      <Topbar
        crumbs={[
          { label: 'People', href: rosterHref },
          { label: learner.name, href: rosterHref },
          { label: 'Grant extension' },
        ]}
      />
      <Page>
        <PageHeader
          title="Grant extension"
          description={`${learner.name} · ${assignment.title}`}
          actions={
            assignments.length > 1 && (
              <UrlSelect
                name="assignment"
                label="Assignment"
                value={assignment.slug}
                options={assignments.map((item) => ({ value: item.slug, label: item.title }))}
              />
            )
          }
        />
        <SplitLayout
          main={
            <ExtensionForm
              key={assignment.id}
              courseSlug={course.slug}
              learnerId={learner.id}
              assignmentId={assignment.id}
              learnerFirstName={learner.firstName}
              courseDeadlineLabel={
                assignment.dueAt ? formatDayTime(assignment.dueAt) : 'No deadline set'
              }
              courseDeadlineDay={dueDay}
              deadlineTime={assignment.dueAt ? formatTime(assignment.dueAt) : '11:59 PM'}
              initialDay={
                submission.extendedTo ? wallDay(submission.extendedTo) : addDays(dueDay, 3)
              }
              initialReason={submission.extensionReason ?? ''}
              extended={Boolean(submission.extendedTo)}
              backHref={rosterHref}
            />
          }
          aside={
            <section
              aria-labelledby="record-title"
              className="flex flex-col gap-4 rounded-lg bg-muted p-5"
            >
              <div className="flex flex-col gap-0.5">
                <h2 id="record-title" className="text-sm font-medium text-muted-foreground">
                  Learner record
                </h2>
                <p className="text-lg font-semibold">{learner.name}</p>
              </div>
              <dl className="flex flex-col divide-y divide-border text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Course enrollment</dt>
                  <dd>{enrollment.status === 'enrolled' ? 'Active' : 'Invite pending'}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{assignment.title}</dt>
                  <dd>{submissionStatusLabels[submission.status]}</dd>
                </div>
                {submission.extendedTo && (
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-muted-foreground">Current extension</dt>
                    <dd className="text-right">{formatDateTime(submission.extendedTo)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Other extensions</dt>
                  <dd>{otherExtensions === 0 ? 'None' : otherExtensions}</dd>
                </div>
              </dl>
              <p className="border-t pt-4 text-sm text-muted-foreground">
                Applies to {learner.firstName} only.
              </p>
            </section>
          }
        />
      </Page>
    </>
  )
}
