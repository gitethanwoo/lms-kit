import Link from 'next/link'

import { StateBadge } from '@/components/lms/status-badge'
import { courseCrumbs, coursePath, loadAssignment, submittedAttemptCount } from '@/components/teach/authoring/load'
import { VersionScope } from '@/components/teach/authoring/version-scope'
import { Page, PageActions, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { plural } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import { currentRubric, rubricTotal } from '@/lms/queries'
import type { AssignmentVersion } from '@/lms/types'

type Params = { course: string; assignment: string }

function VersionColumn({
  version,
  previous,
}: {
  version: AssignmentVersion
  previous?: AssignmentVersion
}) {
  return (
    <section aria-label={`Version ${version.number}`} className="flex flex-col gap-3 rounded-lg border p-4">
      <h3 className="flex flex-wrap items-center gap-2 font-medium">
        Version {version.number} · {plural(version.criteria.length, 'criterion', 'criteria')}
        <StateBadge tone={version.state === 'published' ? 'progress' : 'neutral'}>
          {version.state === 'published' ? 'Published' : 'Draft'}
        </StateBadge>
      </h3>
      <ul className="flex flex-col divide-y text-sm">
        {version.criteria.map((criterion) => {
          const isNew = previous && !previous.criteria.some((item) => item.id === criterion.id)
          return (
            <li key={criterion.id} className="flex items-center justify-between gap-3 py-2">
              <span className="flex items-center gap-2">
                {criterion.title}
                {isNew && <StateBadge tone="attention">New</StateBadge>}
              </span>
              <span className="tabular-nums text-muted-foreground">{criterion.points} points</span>
            </li>
          )
        })}
        <li className="flex items-center justify-between py-2 font-medium">
          <span>Total</span>
          <span className="tabular-nums">{rubricTotal(version.criteria)} points</span>
        </li>
      </ul>
    </section>
  )
}

/** 30 · Version an assignment: publish a new rubric without regrading old work. */
export default async function UpdateAssignmentPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, assignment: assignmentSlug } = await params
  const { course, assignment } = loadAssignment(courseSlug, assignmentSlug)
  const base = `${coursePath(course)}/assignments/${assignment.slug}`
  const live = currentRubric(assignment)
  const draft = assignment.versions.find((version) => version.state === 'draft')
  const existing = submittedAttemptCount(assignment.slug)

  return (
    <>
      <Topbar
        crumbs={courseCrumbs(course, { label: assignment.title, href: base }, { label: 'Update assignment' })}
      />
      <Page width="narrow">
        <PageHeader title="Update assignment" description={assignment.title} />
        {!draft ? (
          <p className="text-muted-foreground">There is no draft version of this assignment.</p>
        ) : (
          <>
            <VersionScope existing={existing} />
            <div className="grid gap-4 md:grid-cols-2">
              <VersionColumn version={live} />
              <VersionColumn version={draft} previous={live} />
            </div>
            <p className="text-sm text-muted-foreground">
              Version {live.number} stays in the assignment history, with the grades given under it.
            </p>
          </>
        )}
        <PageActions>
          <Link href={base} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
            Keep editing
          </Link>
          {draft && (
            <Link href={base} className={buttonVariants({ size: 'lg' })}>
              Publish version {draft.number}
            </Link>
          )}
        </PageActions>
      </Page>
    </>
  )
}
