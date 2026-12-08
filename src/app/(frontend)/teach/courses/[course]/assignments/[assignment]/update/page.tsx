import Link from 'next/link'

import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageActions, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import {
  courseCrumbs,
  coursePath,
  instructorName,
  loadAssignment,
  submittedWork,
} from '@/components/teach/authoring/load'
import { PublishAssignmentButton } from '@/components/teach/authoring/publish-assignment-button'
import { VersionScope } from '@/components/teach/authoring/version-scope'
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
    <section
      aria-label={`Version ${version.number}`}
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <h3 className="flex flex-wrap items-center gap-2 font-medium">
        Version {version.number} · {plural(version.criteria.length, 'criterion', 'criteria')}
        <StateBadge tone={version.state === 'published' ? 'progress' : 'neutral'}>
          {version.state === 'published' ? 'Published' : 'Draft'}
        </StateBadge>
      </h3>
      <ul className="flex flex-col divide-y text-sm">
        {version.criteria.map((criterion) => {
          const before = previous?.criteria.find((item) => item.id === criterion.id)
          const isNew = previous && !before
          const changed =
            before && (before.title !== criterion.title || before.points !== criterion.points)
          return (
            <li key={criterion.id} className="flex items-center justify-between gap-3 py-2">
              <span className="flex items-center gap-2">
                {criterion.title}
                {isNew && <StateBadge tone="attention">New</StateBadge>}
                {changed && <StateBadge>Changed</StateBadge>}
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

/** 30 · Version an assignment: publish a new rubric without regrading returned work. */
export default async function UpdateAssignmentPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, assignment: assignmentSlug } = await params
  const { course, assignment, canPublish } = await loadAssignment(courseSlug, assignmentSlug)
  const base = `${coursePath(course)}/assignments/${assignment.slug}`
  const live = assignment.versions.find((version) => version.state === 'published')
  const draft = assignment.versions.find((version) => version.state === 'draft')
  const work = await submittedWork(assignment)
  const removed =
    live && draft
      ? live.criteria.filter(
          (criterion) => !draft.criteria.some((item) => item.id === criterion.id),
        )
      : []

  return (
    <>
      <Topbar
        crumbs={courseCrumbs(
          course,
          { label: assignment.title, href: base },
          { label: 'Update assignment' },
        )}
      />
      <Page width="narrow">
        <PageHeader title="Update assignment" description={assignment.title} />
        {!draft ? (
          <p className="text-muted-foreground">
            There is no draft version of this assignment. Change the rubric and save a draft first.
          </p>
        ) : (
          <>
            <VersionScope work={work} nextVersion={draft.number} />
            <div className="grid gap-4 md:grid-cols-2">
              <VersionColumn version={live ?? currentRubric(assignment)} />
              <VersionColumn version={draft} previous={live} />
            </div>
            {removed.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Removed in version {draft.number}: {removed.map((item) => item.title).join(', ')}.
              </p>
            )}
            {live && (
              <p className="text-sm text-muted-foreground">
                Version {live.number} stays in the assignment history.
              </p>
            )}
          </>
        )}
        <PageActions>
          <Link href={base} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
            Keep editing
          </Link>
          {draft &&
            (canPublish ? (
              <PublishAssignmentButton courseSlug={course.slug} assignmentSlug={assignment.slug}>
                Publish version {draft.number}
              </PublishAssignmentButton>
            ) : (
              <span className="text-sm text-muted-foreground">
                Only {await instructorName(course)} can publish a new version.
              </span>
            ))}
        </PageActions>
      </Page>
    </>
  )
}
