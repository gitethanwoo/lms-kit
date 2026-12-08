import { ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'

import { itemHref } from '@/components/learn/course-data'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDayTime } from '@/lms/format'
import { effectiveDue, findAssignment, getSubmission, learnerItems } from '@/lms/queries'
import { enrolledCourses, requireViewer } from '@/lms/viewer'

function hrefOf(courseSlug: string, assignmentSlug: string) {
  return itemHref(courseSlug, { kind: 'assignment', slug: assignmentSlug })
}

/** Every assignment across the learner's courses, with where each stands. */
export default async function AssignmentsPage() {
  const viewer = await requireViewer('/assignments')
  const courses = await enrolledCourses(viewer)
  const rows = (
    await Promise.all(
      courses.flatMap((course) =>
        learnerItems(course)
          .filter((item) => item.kind === 'assignment')
          .map(async (item) => {
            const assignment = await findAssignment(course.slug, item.slug, { view: 'learning' })
            if (!assignment) return []
            const submission = await getSubmission(assignment, viewer.person.id)
            return [{ course, assignment, submission, due: effectiveDue(assignment, submission) }]
          }),
      ),
    )
  ).flat()

  return (
    <>
      <Topbar crumbs={[{ label: 'Assignments' }]} />
      <Page>
        <PageHeader title="Assignments" />
        {rows.length === 0 ? (
          <p className="text-muted-foreground">No assignments yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Assignment</TableHead>
                <TableHead className="hidden sm:table-cell">Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">
                  <span className="sr-only">Open</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ course, assignment, submission, due }) => (
                <TableRow key={`${course.slug}-${assignment.slug}`}>
                  <TableCell>
                    <span className="flex items-center gap-3">
                      <ClipboardListIcon
                        aria-hidden
                        className="size-5 shrink-0 text-muted-foreground"
                      />
                      <span className="flex min-w-0 flex-col">
                        <Link
                          href={hrefOf(course.slug, assignment.slug)}
                          className="font-medium hover:underline"
                        >
                          {assignment.title}
                        </Link>
                        <span className="text-sm text-muted-foreground">{course.title}</span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {due ? formatDayTime(due) : 'No due date'}
                  </TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={submission.status} />
                  </TableCell>
                  <TableCell className="hidden text-right sm:table-cell">
                    <Link
                      href={hrefOf(course.slug, assignment.slug)}
                      className={buttonVariants({ variant: 'outline' })}
                    >
                      {submission.status === 'graded' ? 'View feedback' : 'Open'}
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Page>
    </>
  )
}
