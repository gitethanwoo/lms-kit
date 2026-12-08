import { UsersIcon } from 'lucide-react'
import Link from 'next/link'

import { PersonName } from '@/components/lms/person-avatar'
import { RouteSheet } from '@/components/lms/route-sheet'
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
  plural,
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

  const totals = new Map(
    await Promise.all(
      columns.map(async (column) => [column.item.slug, await columnTotal(column)] as const),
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
      <Page>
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
          <>
            <div className="overflow-x-auto rounded-lg border">
              <Table className="w-auto border-collapse [&_td]:border-r [&_th]:border-r">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="sticky left-0 z-10 min-w-56 bg-background align-bottom">
                      <span className="text-muted-foreground">
                        {plural(learners.length, 'learner')}
                      </span>
                    </TableHead>
                    {columns.map((column) => (
                      <TableHead
                        key={column.item.slug}
                        className="h-auto w-36 min-w-36 py-3 align-top font-normal whitespace-normal"
                      >
                        <span className="block text-xs text-muted-foreground">
                          {column.kind === 'quiz'
                            ? 'Quiz'
                            : column.item.dueAt
                              ? `Due ${formatDate(column.item.dueAt)}`
                              : 'No due date'}
                        </span>
                        <Link
                          href={itemHref(course.slug, column)}
                          className="line-clamp-2 font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          {column.item.title}
                        </Link>
                        <span className="mt-1 block border-t pt-1 text-xs text-muted-foreground">
                          out of {totals.get(column.item.slug)}
                        </span>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableCell className="sticky left-0 z-10 bg-muted py-3">
                      <span className="flex items-center gap-3 font-medium">
                        <UsersIcon className="size-4 text-muted-foreground" aria-hidden />
                        Class average
                      </span>
                    </TableCell>
                    {columns.map((column) => {
                      const average = averageOf(
                        learners.map((learner) => cells.get(`${learner.id}:${column.item.slug}`)),
                      )
                      return (
                        <TableCell key={column.item.slug} className="px-3 tabular-nums">
                          {average ?? <span className="text-muted-foreground">—</span>}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                  {learners.map((learner) => (
                    <TableRow key={learner.id} className="hover:bg-transparent">
                      <TableCell className="sticky left-0 z-10 bg-background py-2.5">
                        <PersonName person={learner} size="sm" />
                      </TableCell>
                      {columns.map((column) => {
                        const selected =
                          selection?.learner.id === learner.id &&
                          selection.column.item.slug === column.item.slug
                        const cell = cells.get(`${learner.id}:${column.item.slug}`)
                        if (!cell) return null
                        return (
                          <TableCell key={column.item.slug} className="p-0">
                            <Link
                              href={cellHref(learner.id, column.item.slug)}
                              scroll={false}
                              aria-current={selected ? 'true' : undefined}
                              aria-label={`${learner.name}, ${column.item.title}: ${cell.label}`}
                              className={cn(
                                'flex h-full min-h-12 flex-col justify-center px-3 py-2 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
                                selected &&
                                  'bg-accent ring-2 ring-primary ring-inset hover:bg-accent',
                              )}
                            >
                              {cell.score !== undefined ? (
                                <span className="font-medium tabular-nums">{cell.score}</span>
                              ) : (
                                <span
                                  className={cn(
                                    'text-xs',
                                    cell.tone === 'missing'
                                      ? 'font-medium text-destructive'
                                      : cell.tone === 'waiting'
                                        ? 'font-medium text-foreground'
                                        : 'text-muted-foreground',
                                  )}
                                >
                                  {cell.label}
                                </span>
                              )}
                              {cell.note && (
                                <span className="text-xs text-muted-foreground italic">
                                  {cell.note}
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
              <RouteSheet
                closeHref={gradebookHref}
                title={selection.learner.name}
                description={selection.column.item.title}
              >
                <HistoryList
                  column={selection.column}
                  learner={selection.learner}
                  canExtend={canExtend}
                />
              </RouteSheet>
            )}
          </>
        )}
      </Page>
    </>
  )
}

type Cell = {
  score?: number
  label: string
  note?: string
  tone?: 'missing' | 'waiting' | 'quiet'
}

function itemHref(courseSlug: string, column: Column) {
  return `/teach/courses/${courseSlug}/${column.kind === 'quiz' ? 'quizzes' : 'assignments'}/${column.item.slug}`
}

function averageOf(cells: (Cell | undefined)[]) {
  const scores = cells.flatMap((cell) => (cell?.score === undefined ? [] : [cell.score]))
  if (scores.length === 0) return undefined
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length
  return Number.isInteger(mean) ? String(mean) : mean.toFixed(1)
}

async function columnTotal(column: Column) {
  return column.kind === 'quiz' ? column.item.questions.length : rubricTotal(rubricFor(column.item))
}

async function gradeCell(column: Column, learner: Person): Promise<Cell> {
  if (column.kind === 'quiz') {
    const result = await quizResult(column.item, learner.id)
    if (!result) return { label: 'Not started', tone: 'quiet' }
    return { score: result.correct, label: `${result.correct} of ${result.total}` }
  }
  const submission = await getSubmission(column.item, learner.id)
  const extended = submission.extendedTo
    ? `Extended to ${formatDate(submission.extendedTo)}`
    : undefined
  if (submission.status === 'graded') {
    const score = attemptScore(latestAttempt(submission).review)
    return { score, label: `${score ?? '—'} of ${rubricTotal(rubricFor(column.item))}` }
  }
  const label = submissionStatusLabels[submission.status]
  if (submission.status === 'missing') return { label, tone: 'missing', note: extended }
  if (submission.status === 'submitted') return { label: 'To grade', tone: 'waiting' }
  if (submission.status === 'resubmitted')
    return { label: 'To grade', tone: 'waiting', note: 'Resubmitted' }
  return { label, tone: 'quiet', note: extended }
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
