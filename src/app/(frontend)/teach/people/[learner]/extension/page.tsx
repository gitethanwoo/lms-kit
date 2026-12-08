import { notFound } from 'next/navigation'

import { Page, PageHeader, SplitLayout } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { courseAssignments, teachingCourse } from '@/components/teach/teaching/data'
import { ExtensionForm } from '@/components/teach/teaching/extension-form'
import { formatDayTime, formatTime, submissionStatusLabels } from '@/lms/format'
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import { getExtension, getSubmission, listRoster } from '@/lms/queries'

/** Day part of a wall-clock ISO string, plus some days. */
function addDays(iso: string, days: number) {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00`)
  date.setDate(date.getDate() + days)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 28 · Grant an extension to one learner. */
export default async function ExtensionPage({ params, searchParams }: ScreenProps<{ learner: string }>) {
  const { learner: learnerId } = await params
  const query = await searchParams
  const moment = await momentFrom(searchParams)
  const course = teachingCourse(moment)
  const enrollment = listRoster(course.slug).find((row) => row.learnerId === learnerId)
  const assignments = courseAssignments(course)
  const assignment = assignments.find((item) => item.slug === param(query.assignment)) ?? assignments[0]
  if (!enrollment || !assignment) notFound()

  const learner = enrollment.person
  const extension = getExtension(learner.id, assignment.slug)
  const submission = getSubmission(assignment.slug, learner.id, { moment })

  return (
    <>
      <Topbar
        crumbs={[
          { label: 'People', href: '/teach/people' },
          { label: learner.name, href: '/teach/people' },
          { label: 'Grant extension' },
        ]}
      />
      <Page>
        <PageHeader title="Grant extension" description={`${learner.name} · ${assignment.title}`} />
        <SplitLayout
          main={
            <ExtensionForm
              learnerFirstName={learner.firstName}
              courseDeadlineLabel={formatDayTime(assignment.dueAt)}
              courseDeadlineDay={assignment.dueAt.slice(0, 10)}
              deadlineTime={formatTime(assignment.dueAt)}
              initialDay={(extension?.until ?? addDays(assignment.dueAt, 3)).slice(0, 10)}
              initialReason={extension?.reason ?? ''}
              backHref="/teach/people"
            />
          }
          aside={
            <section aria-labelledby="record-title" className="flex flex-col gap-4 rounded-lg bg-muted p-5">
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
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Previous extensions</dt>
                  <dd>None</dd>
                </div>
              </dl>
              <p className="border-t pt-4 text-sm text-muted-foreground">Applies to {learner.firstName} only.</p>
            </section>
          }
        />
      </Page>
    </>
  )
}
