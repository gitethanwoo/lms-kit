import Link from 'next/link'

import AssignmentEditorPage from '@/app/(frontend)/teach/courses/[course]/assignments/[assignment]/page'
import { RouteDialog } from '@/components/lms/route-dialog'
import {
  coursePath,
  instructorName,
  loadAssignment,
  submittedWork,
} from '@/components/teach/authoring/load'
import { PublishAssignmentButton } from '@/components/teach/authoring/publish-assignment-button'
import { buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { plural } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import { currentRubric, rubricTotal } from '@/lms/queries'
import type { RubricCriterion } from '@/lms/types'
import { cn } from '@/lib/utils'

type Params = { course: string; assignment: string }

type Row = { id: string; title: string; before?: RubricCriterion; after?: RubricCriterion }

/**
 * 30 · Version an assignment: publishing a changed rubric makes a new version.
 * A dialog over the assignment editor shows both versions in one table, with
 * what changed marked, and says which work the new version grades.
 */
export default async function UpdateAssignmentPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, assignment: assignmentSlug } = await params
  const { course, assignment, canPublish } = await loadAssignment(courseSlug, assignmentSlug)
  const base = `${coursePath(course)}/assignments/${assignment.slug}`
  const live = assignment.versions.find((version) => version.state === 'published')
  const draft = assignment.versions.find((version) => version.state === 'draft')
  const work = await submittedWork(assignment)
  const editor = <AssignmentEditorPage params={params} searchParams={Promise.resolve({})} />

  if (!draft) {
    return (
      <>
        {editor}
        <RouteDialog
          closeHref={base}
          title="Nothing to publish"
          description="Change the rubric and save a draft first. Publishing it makes a new version."
        >
          <div className="flex justify-end">
            <Link href={base} scroll={false} className={buttonVariants({ variant: 'outline' })}>
              Back to the assignment
            </Link>
          </div>
        </RouteDialog>
      </>
    )
  }

  const previous = live ?? currentRubric(assignment)
  const rows: Row[] = [
    ...draft.criteria.map((after) => {
      const before = previous.criteria.find((item) => item.id === after.id)
      return { id: after.id, title: after.title, before, after }
    }),
    ...previous.criteria
      .filter((before) => !draft.criteria.some((item) => item.id === before.id))
      .map((before) => ({ id: before.id, title: before.title, before })),
  ]
  const scope = [
    work.graded > 0 && `${plural(work.graded, 'returned grade')} keep their scores.`,
    work.waiting > 0 &&
      `${plural(work.waiting, 'submission')} waiting for review will be graded with version ${draft.number}.`,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      {editor}
      <RouteDialog
        closeHref={base}
        title={`Publish version ${draft.number} of the rubric?`}
        description={`Learners and graders see version ${draft.number} from now on. Version ${previous.number} stays in the assignment history.`}
        className="max-w-xl"
      >
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Criterion</TableHead>
                <TableHead className="w-28 text-right">Version {previous.number}</TableHead>
                <TableHead className="w-28 text-right">Version {draft.number}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const added = !row.before
                const removed = !row.after
                const changed =
                  row.before &&
                  row.after &&
                  (row.before.points !== row.after.points || row.before.title !== row.after.title)
                return (
                  <TableRow
                    key={row.id}
                    className={cn(
                      'hover:bg-transparent',
                      added && 'bg-emerald-50 hover:bg-emerald-50 dark:bg-emerald-950/40',
                      removed && 'bg-red-50 hover:bg-red-50 dark:bg-red-950/40',
                    )}
                  >
                    <TableCell className={cn('whitespace-normal', removed && 'line-through')}>
                      {row.title}
                      {(added || removed || changed) && (
                        <span className="ml-2 text-xs font-medium text-muted-foreground no-underline">
                          {added ? 'New' : removed ? 'Removed' : 'Changed'}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {row.before ? row.before.points : '—'}
                    </TableCell>
                    <TableCell
                      className={cn('text-right tabular-nums', (added || changed) && 'font-medium')}
                    >
                      {row.after ? row.after.points : '—'}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell>Total points</TableCell>
                <TableCell className="text-right tabular-nums">
                  {rubricTotal(previous.criteria)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {rubricTotal(draft.criteria)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
        {scope && <p className="text-muted-foreground">{scope}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Link href={base} scroll={false} className={buttonVariants({ variant: 'outline' })}>
            Keep editing
          </Link>
          {canPublish ? (
            <PublishAssignmentButton courseSlug={course.slug} assignmentSlug={assignment.slug}>
              Publish version {draft.number}
            </PublishAssignmentButton>
          ) : (
            <span className="text-sm text-muted-foreground">
              Only {await instructorName(course)} can publish a new version.
            </span>
          )}
        </div>
      </RouteDialog>
    </>
  )
}
