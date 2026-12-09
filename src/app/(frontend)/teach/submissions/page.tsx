import { ChevronRightIcon } from 'lucide-react'
import Link from 'next/link'

import { LinkTabs } from '@/components/lms/link-tabs'
import { PersonName } from '@/components/lms/person-avatar'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { CourseSwitcher } from '@/components/teach/teaching/course-switcher'
import { courseSubmissions, teachingWorkspace } from '@/components/teach/teaching/data'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { UrlSelect } from '@/components/teach/teaching/url-select'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { attemptLabel, latestAttempt, needsReview } from '@/lms/queries'
import { cn } from '@/lib/utils'

/** 20 · Triage submissions: work waiting for review, newest first. */
export default async function SubmissionsPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const { courses, course } = await teachingWorkspace(param(query.course), 'grade')
  if (!course) return <NoAccess crumb="Submissions" need="grade" />

  const tab = param(query.tab) === 'returned' ? 'returned' : 'review'
  const attempts = param(query.attempts) ?? 'all'

  const all = await courseSubmissions(course)
  const assignmentOptions = [
    ...new Map(all.map((row) => [row.assignment.slug, row.assignment])).values(),
  ].map((assignment) => ({ value: assignment.slug, label: assignment.title }))
  const assignment =
    assignmentOptions.find((option) => option.value === param(query.assignment))?.value ??
    assignmentOptions[0]?.value ??
    ''

  const inTab = (row: (typeof all)[number]) =>
    tab === 'review'
      ? needsReview(row.submission)
      : row.submission.status === 'revision-requested' || row.submission.status === 'graded'

  const rows = all
    .filter((row) => row.submission.id && row.submission.attempts.length > 0)
    .filter((row) => row.assignment.slug === assignment)
    .filter((row) => {
      const latest = latestAttempt(row.submission)
      if (attempts === 'first') return latest.number === 1
      if (attempts === 'revisions') return latest.number > 1
      return true
    })
    .sort((a, b) =>
      latestAttempt(b.submission).submittedAt.localeCompare(
        latestAttempt(a.submission).submittedAt,
      ),
    )

  const shown = rows.filter(inTab)
  const waiting = rows.filter((row) => needsReview(row.submission))
  const next = waiting[0]

  const tabHref = (value: 'review' | 'returned') =>
    withCourse(
      `/teach/submissions?${new URLSearchParams({ tab: value, assignment, attempts })}`,
      course.slug,
    )

  return (
    <>
      <Topbar crumbs={[{ label: 'Submissions' }]} />
      <Page>
        <PageHeader
          title="Submissions"
          actions={
            next ? (
              <Link
                href={`/teach/submissions/${next.submission.id}`}
                className={buttonVariants({ size: 'lg' })}
              >
                Review next
              </Link>
            ) : undefined
          }
        >
          <LinkTabs
            label="Queue"
            items={[
              {
                label: 'Needs review',
                href: tabHref('review'),
                active: tab === 'review',
                count: waiting.length,
              },
              {
                label: 'Returned',
                href: tabHref('returned'),
                active: tab === 'returned',
              },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <CourseSwitcher courses={courses} current={course} />
            {assignmentOptions.length > 0 && (
              <UrlSelect
                name="assignment"
                label="Assignment"
                value={assignment}
                options={assignmentOptions}
              />
            )}
            <UrlSelect
              name="attempts"
              label="Attempts"
              value={attempts}
              options={[
                { value: 'all', label: 'All attempts' },
                { value: 'first', label: 'First submissions' },
                { value: 'revisions', label: 'Revisions' },
              ]}
            />
          </div>
        </PageHeader>

        {shown.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {assignmentOptions.length === 0
                  ? 'No published assignments'
                  : tab === 'review'
                    ? 'Nothing waiting for review'
                    : 'Nothing returned yet'}
              </EmptyTitle>
              <EmptyDescription>
                {assignmentOptions.length === 0
                  ? 'Work appears here once an assignment is published and learners submit.'
                  : tab === 'review'
                    ? 'New submissions and revisions appear here.'
                    : 'Work you grade or send back for revision appears here.'}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table className="sm:min-w-xl">
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">
                  <span className="sr-only">Work</span>
                </TableHead>
                <TableHead>Learner</TableHead>
                <TableHead className="hidden sm:table-cell">Attempt</TableHead>
                <TableHead className="hidden sm:table-cell">Handed in</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">Open</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((row) => {
                const latest = latestAttempt(row.submission)
                const href = `/teach/submissions/${row.submission.id}`
                const isNext = tab === 'review' && row === next
                return (
                  <TableRow
                    key={row.submission.id}
                    className={cn('relative', isNext && 'bg-muted/60')}
                  >
                    <TableCell className="py-2">
                      <div className="w-16 overflow-hidden rounded-md">
                        <Photo image={latest.file.image} ratio="4/3" sizes="4rem" />
                      </div>
                    </TableCell>
                    <TableCell className="max-w-0 sm:max-w-none">
                      <Link
                        href={href}
                        className="after:absolute after:inset-0 focus-visible:outline-none"
                      >
                        <PersonName
                          person={row.learner}
                          detail={
                            <span className="sm:hidden">
                              {attemptLabel(latest.number)} · {formatDateTime(latest.submittedAt)}
                            </span>
                          }
                        />
                      </Link>
                      <div className="mt-1.5 ml-11 sm:hidden">
                        <SubmissionStatusBadge status={row.submission.status} />
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {attemptLabel(latest.number)}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatDateTime(latest.submittedAt)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <SubmissionStatusBadge status={row.submission.status} />
                    </TableCell>
                    <TableCell>
                      <ChevronRightIcon aria-hidden className="size-4 text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Page>
    </>
  )
}
