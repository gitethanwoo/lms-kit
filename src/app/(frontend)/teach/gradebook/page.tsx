import { XIcon } from 'lucide-react'
import Link from 'next/link'

import { PersonName } from '@/components/lms/person-avatar'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { CourseSwitcher } from '@/components/teach/teaching/course-switcher'
import {
  allows,
  courseAssignments,
  courseQuizzes,
  quizResult,
  rubricFor,
  teachingWorkspace,
} from '@/components/teach/teaching/data'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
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
import {
  formatDate,
  formatDateTime,
  formatScore,
  formatTime,
  submissionStatusLabels,
} from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import {
  attemptScore,
  getSubmission,
  gradeHistory,
  latestAttempt,
  listRoster,
  rubricTotal,
} from '@/lms/queries'
import type { Assignment, Person, Quiz } from '@/lms/types'
import { cn } from '@/lib/utils'

type Column = { kind: 'assignment'; item: Assignment } | { kind: 'quiz'; item: Quiz }

/** 22 · Gradebook: every learner against every graded item, with a history drawer. */
export default async function GradebookPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const { viewer, courses, course } = await teachingWorkspace(param(query.course), 'grade')
  if (!course) return <NoAccess crumb="Gradebook" need="grade" />
  const canExtend = allows(viewer, course.slug, 'instruct')

  const learners = (await listRoster(course.slug)).flatMap((row) =>
    row.status === 'enrolled' && row.person ? [row.person] : [],
  )
  const [assignments, quizzes] = await Promise.all([
    courseAssignments(course),
    courseQuizzes(course),
  ])
  const columns: Column[] = [
    ...assignments.map((item) => ({ kind: 'assignment' as const, item })),
    ...quizzes.map((item) => ({ kind: 'quiz' as const, item })),
  ]
  const cells = new Map(
    await Promise.all(
      learners.flatMap((learner) =>
        columns.map(
          async (column) =>
            [`${learner.id}:${column.item.slug}`, await gradeCell(column, learner)] as const,
        ),
      ),
    ),
  )

  const selectedLearner = learners.find((learner) => learner.id === param(query.learner))
  const selectedColumn = columns.find((column) => column.item.slug === param(query.item))
  const selection =
    selectedLearner && selectedColumn
      ? { learner: selectedLearner, column: selectedColumn }
      : undefined

  const gradebookHref = withCourse('/teach/gradebook', course.slug)
  const cellHref = (learnerId: string, itemSlug: string) =>
    withCourse(`/teach/gradebook?learner=${learnerId}&item=${itemSlug}`, course.slug)

  return (
    <>
      <Topbar crumbs={[{ label: 'Gradebook', href: gradebookHref }, { label: course.title }]} />
      <Page width="wide">
        <PageHeader
          title="Gradebook"
          description={course.title}
          actions={<CourseSwitcher courses={courses} current={course} />}
        />
        {learners.length === 0 || columns.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Nothing to grade yet</EmptyTitle>
              <EmptyDescription>
                {learners.length === 0
                  ? 'Grades appear here once learners enroll.'
                  : 'Grades appear here once a quiz or assignment is published.'}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div
            className={cn('grid gap-8', selection && 'lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-0')}
          >
            <div className={cn('min-w-0', selection && 'lg:pr-8')}>
              <Table className="min-w-xl">
                <TableHeader>
                  <TableRow>
                    <TableHead>Learner</TableHead>
                    {columns.map((column) => (
                      <TableHead key={column.item.slug}>
                        {column.item.title}
                        <span className="block text-xs font-normal text-muted-foreground">
                          {column.kind === 'assignment' ? 'Assignment' : 'Quiz'}
                        </span>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {learners.map((learner) => (
                    <TableRow key={learner.id} className="hover:bg-transparent">
                      <TableCell className="py-3">
                        <PersonName person={learner} />
                      </TableCell>
                      {columns.map((column) => {
                        const selected =
                          selection?.learner.id === learner.id &&
                          selection.column.item.slug === column.item.slug
                        const cell = cells.get(`${learner.id}:${column.item.slug}`)
                        if (!cell) return null
                        return (
                          <TableCell key={column.item.slug} className="p-1">
                            <Link
                              href={cellHref(learner.id, column.item.slug)}
                              aria-current={selected ? 'true' : undefined}
                              aria-label={`${learner.name}, ${column.item.title}: ${cell.primary}${cell.secondary ? `, ${cell.secondary}` : ''}`}
                              className={cn(
                                'flex flex-col rounded-md px-3 py-2 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                                selected && 'bg-accent text-accent-foreground hover:bg-accent',
                              )}
                            >
                              <span className={cn('tabular-nums', cell.score && 'font-medium')}>
                                {cell.primary}
                              </span>
                              {cell.secondary && (
                                <span className="text-xs text-muted-foreground">
                                  {cell.secondary}
                                </span>
                              )}
                            </Link>
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {selection && (
              <aside
                aria-labelledby="grade-history-title"
                className="flex flex-col gap-5 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <h2 id="grade-history-title" className="text-base font-semibold">
                      Grade history
                    </h2>
                    <p className="text-sm">{selection.learner.name}</p>
                    <p className="text-sm text-muted-foreground">{selection.column.item.title}</p>
                  </div>
                  <Link
                    href={gradebookHref}
                    aria-label="Close grade history"
                    className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                  >
                    <XIcon />
                  </Link>
                </div>
                <HistoryList
                  column={selection.column}
                  learner={selection.learner}
                  canExtend={canExtend}
                />
              </aside>
            )}
          </div>
        )}
      </Page>
    </>
  )
}

type Cell = { primary: string; secondary?: string; score: boolean }

async function gradeCell(column: Column, learner: Person): Promise<Cell> {
  if (column.kind === 'quiz') {
    const result = await quizResult(column.item, learner.id)
    if (!result) return { primary: 'Not started', score: false }
    return { primary: formatScore(result.correct, result.total), secondary: 'Graded', score: true }
  }
  const submission = await getSubmission(column.item, learner.id)
  if (submission.status === 'graded') {
    const total = rubricTotal(rubricFor(column.item))
    return {
      primary: formatScore(attemptScore(latestAttempt(submission).review), total),
      secondary: 'Graded',
      score: true,
    }
  }
  return {
    primary: submissionStatusLabels[submission.status],
    secondary: submission.extendedTo
      ? `Extended to ${formatDateTime(submission.extendedTo)}`
      : undefined,
    score: false,
  }
}

async function HistoryList({
  column,
  learner,
  canExtend,
}: {
  column: Column
  learner: Person
  canExtend: boolean
}) {
  if (column.kind === 'quiz') {
    const result = await quizResult(column.item, learner.id)
    if (!result) return <p className="text-sm text-muted-foreground">No attempts yet.</p>
    return (
      <ol className="flex flex-col divide-y border-y">
        {result.attempts.map((attempt) => {
          const correct = column.item.questions.filter(
            (question, index) => attempt.answers[index] === question.correct,
          ).length
          return (
            <li key={attempt.number} className="flex flex-col gap-0.5 py-3 text-sm">
              <span className="text-muted-foreground tabular-nums">
                {formatDateTime(attempt.submittedAt!)}
              </span>
              <span className="font-medium">
                Attempt {attempt.number} · {formatScore(correct, column.item.questions.length)}
              </span>
              <span className="text-muted-foreground">Graded automatically</span>
            </li>
          )
        })}
      </ol>
    )
  }

  const submission = await getSubmission(column.item, learner.id)
  const events = await gradeHistory(submission)
  return (
    <>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {submissionStatusLabels[submission.status]}.
          {submission.extendedTo &&
            ` Deadline extended to ${formatDateTime(submission.extendedTo)}.`}
        </p>
      ) : (
        <ol className="flex flex-col divide-y border-y">
          {events.map((event, index) => (
            <li
              key={`${event.at}-${index}`}
              className="grid grid-cols-[5rem_1fr] gap-x-3 py-3 text-sm"
            >
              <span className="text-muted-foreground tabular-nums">{formatTime(event.at)}</span>
              <span className="font-medium">{event.label}</span>
              <span className="text-xs text-muted-foreground">{formatDate(event.at)}</span>
              <span className="text-muted-foreground">{event.detail}</span>
            </li>
          ))}
        </ol>
      )}
      {submission.attempts.length > 0 ? (
        <Link
          href={`/teach/submissions/${submission.id}`}
          className={buttonVariants({ variant: 'outline', className: 'w-fit' })}
        >
          Open submission
        </Link>
      ) : (
        canExtend && (
          <Link
            href={withCourse(
              `/teach/people/${learner.id}/extension?assignment=${column.item.slug}`,
              column.item.courseSlug,
            )}
            className={buttonVariants({ variant: 'outline', className: 'w-fit' })}
          >
            Grant extension
          </Link>
        )
      )}
    </>
  )
}
