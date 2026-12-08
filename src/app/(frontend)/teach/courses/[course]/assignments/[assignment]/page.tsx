import { LinkTabs } from '@/components/lms/link-tabs'
import { AssignmentForm } from '@/components/teach/authoring/assignment-form'
import { courseCrumbs, coursePath, loadAssignment, submittedAttemptCount } from '@/components/teach/authoring/load'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import type { ScreenProps } from '@/lms/page-props'
import { currentRubric } from '@/lms/queries'

type Params = { course: string; assignment: string }

/** 07 · Define an assignment. */
export default async function AssignmentPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, assignment: assignmentSlug } = await params
  const { course, assignment } = loadAssignment(courseSlug, assignmentSlug)
  const base = `${coursePath(course)}/assignments/${assignment.slug}`

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: assignment.title })} />
      <Page width="wide">
        <AssignmentForm
          title={assignment.title}
          tabs={
            <LinkTabs
              label="Assignment"
              items={[
                { label: 'Instructions', href: base, active: true },
                { label: 'Submissions', href: `/teach/submissions?assignment=${assignment.slug}`, active: false },
              ]}
            />
          }
          initial={{
            prompt: assignment.prompt,
            dueAt: assignment.dueAt,
            requirement: assignment.requirement === 'One photograph' ? 'one-photo' : 'document',
            revisions: assignment.revisions,
          }}
          criteria={currentRubric(assignment).criteria}
          submissionCount={submittedAttemptCount(assignment.slug)}
          updateHref={`${base}/update`}
          previewHref={`/learning/${course.slug}/assignments/${assignment.slug}`}
        />
      </Page>
    </>
  )
}
