import { ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'

import { at, enrolledCourses, itemHref, LEARNER_ID } from '@/components/learn/course-data'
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
import { momentFrom, type ScreenProps } from '@/lms/page-props'
import { getAssignment, getSubmission, learnerItems } from '@/lms/queries'

/** Every assignment across the learner's courses, with where each stands. */
export default async function AssignmentsPage({ searchParams }: ScreenProps) {
  const moment = await momentFrom(searchParams, 'watching')
  const rows = enrolledCourses(moment).flatMap((course) =>
    learnerItems(course)
      .filter((item) => item.kind === 'assignment')
      .map((item) => {
        const submission = getSubmission(item.slug, LEARNER_ID, { moment })
        return { course, assignment: getAssignment(course.slug, item.slug), submission }
      }),
  )

  return (
    <>
      <Topbar crumbs={[{ label: 'Assignments' }]} />
      <Page>
        <PageHeader title="Assignments" />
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
            {rows.map(({ course, assignment, submission }) => (
              <TableRow key={`${course.slug}-${assignment.slug}`}>
                <TableCell>
                  <span className="flex items-center gap-3">
                    <ClipboardListIcon
                      aria-hidden
                      className="size-5 shrink-0 text-muted-foreground"
                    />
                    <span className="flex min-w-0 flex-col">
                      <Link
                        href={at(
                          itemHref(course.slug, { kind: 'assignment', slug: assignment.slug }),
                          moment,
                        )}
                        className="font-medium hover:underline"
                      >
                        {assignment.title}
                      </Link>
                      <span className="text-sm text-muted-foreground">{course.title}</span>
                    </span>
                  </span>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {formatDayTime(submission.extendedTo ?? assignment.dueAt)}
                </TableCell>
                <TableCell>
                  <SubmissionStatusBadge status={submission.status} />
                </TableCell>
                <TableCell className="hidden text-right sm:table-cell">
                  <Link
                    href={at(
                      itemHref(course.slug, { kind: 'assignment', slug: assignment.slug }),
                      moment,
                    )}
                    className={buttonVariants({ variant: 'outline' })}
                  >
                    {submission.status === 'graded' ? 'View feedback' : 'Open'}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Page>
    </>
  )
}
