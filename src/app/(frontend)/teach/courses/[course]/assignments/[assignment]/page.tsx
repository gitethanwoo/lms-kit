import { LinkTabs } from '@/components/lms/link-tabs'
import { Notice } from '@/components/lms/notice'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { AssignmentForm } from '@/components/teach/authoring/assignment-form'
import {
  courseCrumbs,
  coursePath,
  instructorName,
  loadAssignment,
  submittedWork,
  timeZoneLabel,
  wallClock,
} from '@/components/teach/authoring/load'
import { requirementOptions } from '@/lms/commands/authoring'
import { param, type ScreenProps } from '@/lms/page-props'
import { currentRubric } from '@/lms/queries'

type Params = { course: string; assignment: string }

/** 07 · Define an assignment. */
export default async function AssignmentPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, assignment: assignmentSlug } = await params
  const { course, assignment, role, canEdit, canPublish } = await loadAssignment(
    courseSlug,
    assignmentSlug,
  )
  const base = `${coursePath(course)}/assignments/${assignment.slug}`
  const published = assignment.versions.find((version) => version.state === 'published')
  const draft = assignment.versions.find((version) => version.state === 'draft')
  const work = await submittedWork(assignment)
  const justPublished = param((await searchParams).done) === 'published'

  const options = Object.entries(requirementOptions).map(([value, option]) => ({
    value,
    label: `${option.requirement} · ${option.accepts}`,
  }))
  const matched = Object.entries(requirementOptions).find(
    ([, option]) =>
      option.requirement === assignment.requirement && option.accepts === assignment.accepts,
  )?.[0]
  if (!matched && (assignment.requirement || assignment.accepts)) {
    options.push({
      value: 'current',
      label: [assignment.requirement, assignment.accepts].filter(Boolean).join(' · '),
    })
  }

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: assignment.title })} />
      <Page width="wide">
        <AssignmentForm
          courseSlug={course.slug}
          assignmentSlug={assignment.slug}
          title={assignment.title}
          version={JSON.stringify(assignment)}
          tabs={
            <LinkTabs
              label="Assignment"
              items={[
                { label: 'Instructions', href: base, active: true },
                {
                  label: 'Submissions',
                  href: `/teach/submissions?assignment=${assignment.slug}`,
                  active: false,
                },
              ]}
            />
          }
          notice={
            <>
              {justPublished && (
                <Notice tone="success" live title="Published. Learners see this version." />
              )}
              <AccessNotice
                role={role}
                canEdit={canEdit}
                canPublish={canPublish}
                instructor={await instructorName(course)}
              />
            </>
          }
          initial={{
            prompt: assignment.prompt,
            dueAt: wallClock(assignment.dueAt),
            requirement:
              matched ?? (options.some((o) => o.value === 'current') ? 'current' : 'one-photo'),
            revisions: assignment.revisions,
          }}
          requirementOptions={options}
          timeZone={timeZoneLabel()}
          criteria={(draft ?? currentRubric(assignment)).criteria}
          publishedCriteria={published?.criteria}
          status={{
            published: Boolean(published),
            hasDraft: Boolean(published && draft),
            draftNumber: draft?.number,
            liveNumber: published?.number,
          }}
          submissionCount={work.attempts}
          canEdit={canEdit}
          canPublish={canPublish}
          updateHref={`${base}/update`}
          previewHref={`/learning/${course.slug}/assignments/${assignment.slug}`}
        />
      </Page>
    </>
  )
}
