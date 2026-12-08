import { AwardIcon, CheckIcon, CircleIcon, LockIcon, PlayIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { currentItem, instructorOf, itemHref, itemProgress } from '@/components/learn/course-data'
import { DownloadButton } from '@/components/learn/download-button'
import { FileRow } from '@/components/lms/file-row'
import { ItemIcon } from '@/components/lms/item-icon'
import { Flash } from '@/components/lms/flash'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageTitle, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatDate, formatDue, formatScore, plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import {
  attemptScore,
  currentRubric,
  effectiveDue,
  findAssignment,
  findFile,
  findLesson,
  getProgress,
  getSubmission,
  latestAttempt,
  learnerItems,
  lockReason,
  rubricTotal,
  type PlacedItem,
} from '@/lms/queries'
import type { Course, FileAsset, LearnerProgress, OutlineItem, Person } from '@/lms/types'
import { cn } from '@/lib/utils'
import { requireEnrollment } from '@/lms/viewer'

/** 12 · Enroll and start, and 18 · Course complete once every requirement is met. */
export default async function CourseHomePage({
  params,
  searchParams,
}: ScreenProps<{ course: string }>) {
  const { course: slug } = await params
  const query = await searchParams
  const { viewer, course } = await requireEnrollment(slug)
  if (!course) notFound()

  const progress = await getProgress(viewer.person.id, course.slug)
  const crumbs = [{ label: 'My learning', href: '/learning' }, { label: course.title }]
  const welcome = param(query.welcome)

  return (
    <>
      <Topbar crumbs={crumbs} />
      {progress.completedAt ? (
        <CourseComplete
          course={course}
          learner={viewer.person}
          completedAt={progress.completedAt}
        />
      ) : (
        <CourseHome
          course={course}
          progress={progress}
          learner={viewer.person}
          welcome={welcome === 'invited' ? 'invited' : welcome === '1' ? 'enrolled' : undefined}
        />
      )}
    </>
  )
}

async function CourseHome({
  course,
  progress,
  learner,
  welcome,
}: {
  course: Course
  progress: LearnerProgress
  learner: Person
  welcome?: 'enrolled' | 'invited'
}) {
  const next = currentItem(course, progress)
  const nextLesson =
    next?.kind === 'lesson'
      ? await findLesson(course.slug, next.slug, { view: 'learning' })
      : undefined
  const isFirst = progress.completed.length === 0
  const items = learnerItems(course)
  const [states, instructor] = await Promise.all([
    Promise.all(items.map((item) => itemState(course, item, progress, learner.id))),
    instructorOf(course),
  ])
  const stateOf = new Map(items.map((item, index) => [item.slug, states[index]]))
  const done = items.filter((item) => progress.completed.includes(item.slug)).length

  return (
    <Page>
      {welcome && (
        <Flash
          title={
            welcome === 'invited' ? 'Invitation accepted' : `You’re enrolled, ${learner.firstName}`
          }
          description={welcome === 'invited' ? `You’re enrolled, ${learner.firstName}.` : undefined}
          clear={['welcome']}
        />
      )}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <header className="flex flex-col gap-1">
            <PageTitle>{course.title}</PageTitle>
            <p className="text-muted-foreground">
              {instructor.name} · {plural(course.modules.length, 'module')} ·{' '}
              {plural(items.length, 'item')}
            </p>
          </header>

          {course.modules.map((module) => {
            const moduleItems = items.filter((item) => item.moduleNumber === module.number)
            if (moduleItems.length === 0) return null
            const moduleDone = moduleItems.filter((item) =>
              progress.completed.includes(item.slug),
            ).length
            return (
              <section
                key={module.id}
                aria-labelledby={`module-${module.id}`}
                className="overflow-hidden rounded-lg border"
              >
                <header className="flex items-baseline justify-between gap-4 border-b bg-muted/50 px-4 py-3">
                  <h2 id={`module-${module.id}`} className="font-medium">
                    <span className="text-muted-foreground">Module {module.number} · </span>
                    {module.title}
                  </h2>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                    {moduleDone} of {moduleItems.length} done
                  </span>
                </header>
                <ol className="flex flex-col divide-y">
                  {moduleItems.map((item) => {
                    const state = itemProgress(course, item, progress)
                    const reason = lockReason(course, item, progress)
                    const href = itemHref(course.slug, item)
                    return (
                      <li
                        key={item.slug}
                        className={cn(
                          'relative flex items-center gap-3 px-4 py-3',
                          state !== 'locked' && 'hover:bg-muted/40',
                        )}
                      >
                        <ItemIcon
                          kind={item.kind}
                          format={item.format}
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          {state === 'locked' ? (
                            <span className="text-muted-foreground">{item.title}</span>
                          ) : (
                            <Link
                              href={href}
                              className="font-medium after:absolute after:inset-0 focus-visible:outline-none"
                            >
                              {item.title}
                            </Link>
                          )}
                          {reason && (
                            <span className="text-sm text-muted-foreground">{reason}</span>
                          )}
                        </div>
                        {stateOf.get(item.slug)}
                      </li>
                    )
                  })}
                </ol>
              </section>
            )
          })}
        </div>

        <Card className="gap-0 overflow-hidden pt-0 lg:sticky lg:top-20">
          {course.cover && <Photo image={course.cover} ratio="16/9" sizes="20rem" />}
          <CardContent className="flex flex-col gap-4 pt-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">Your progress</span>
                <span className="text-muted-foreground tabular-nums">
                  {done} of {items.length}
                </span>
              </div>
              <Progress
                value={items.length ? (done / items.length) * 100 : 0}
                aria-label="Course progress"
              />
            </div>
            {next && (
              <div className="flex flex-col gap-3 border-t pt-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">
                    {isFirst ? `Start with this ${next.kind}` : 'Up next'}
                  </span>
                  <span className="font-medium">{next.title}</span>
                  {nextLesson?.intro && (
                    <span className="line-clamp-2 text-sm text-muted-foreground">
                      {nextLesson.intro}
                    </span>
                  )}
                </div>
                <Link
                  href={itemHref(course.slug, next)}
                  className={buttonVariants({ className: 'w-full' })}
                >
                  {isFirst ? `Start ${next.kind}` : 'Continue'}
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Page>
  )
}

/** An item's state in words: the assignment's status or due date, else progress. */
async function itemState(
  course: Course,
  item: OutlineItem,
  progress: LearnerProgress,
  learnerId: string,
) {
  const state = itemProgress(course, item, progress)
  if (item.kind === 'assignment' && state !== 'completed') {
    const assignment = await findAssignment(course.slug, item.slug, { view: 'learning' })
    if (assignment) {
      const submission = await getSubmission(assignment, learnerId)
      if (submission.status !== 'not-started') {
        return <SubmissionStatusBadge status={submission.status} />
      }
      const due = effectiveDue(assignment, submission)
      return (
        <span className="text-sm text-muted-foreground">
          {due ? formatDue(due) : 'Not started'}
        </span>
      )
    }
  }
  const label = {
    completed: 'Completed',
    current: 'In progress',
    locked: 'Locked',
    open: 'Not started',
  }[state]
  const Icon = { completed: CheckIcon, current: CircleIcon, locked: LockIcon, open: CircleIcon }[
    state
  ]
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
      <Icon aria-hidden className="size-3.5" />
      {label}
    </span>
  )
}

async function CourseComplete({
  course,
  learner,
  completedAt,
}: {
  course: Course
  learner: Person
  completedAt: string
}) {
  const items = learnerItems(course)
  const finalItem = [...items].reverse().find((item) => item.kind === 'assignment')
  const assignment = finalItem
    ? await findAssignment(course.slug, finalItem.slug, { view: 'learning' })
    : undefined
  const submission = assignment ? await getSubmission(assignment, learner.id) : undefined
  const last = submission && latestAttempt(submission)
  const total = assignment ? rubricTotal(currentRubric(assignment).criteria) : 0
  const instructor = await instructorOf(course)

  // Materials learners can open again: published video lessons and the files they hand out.
  const videoLessons = items.filter((item) => item.kind === 'lesson' && item.format === 'video')
  const files = await materialsOf(course, videoLessons)

  return (
    <Page width="narrow">
      <header className="flex flex-col gap-1">
        <PageTitle>Course complete</PageTitle>
        <p className="text-muted-foreground">
          Every lesson, quiz and assignment is done. Your work stays here to revisit.
        </p>
      </header>

      <article
        aria-label="Certificate of completion"
        className="relative flex flex-col gap-8 overflow-hidden rounded-xl border bg-card p-8 shadow-sm sm:p-10"
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Certificate of completion
            </span>
            <h2 className="font-heading text-3xl font-semibold tracking-tight">{course.title}</h2>
            <p className="text-muted-foreground">
              Awarded to <span className="font-medium text-foreground">{learner.name}</span>
            </p>
          </div>
          <AwardIcon
            aria-hidden
            className="size-12 shrink-0 text-muted-foreground"
            strokeWidth={1.25}
          />
        </div>
        <dl className="grid grid-cols-2 gap-4 border-t pt-5 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">Completed</dt>
            <dd className="font-medium">{formatDate(completedAt)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">Instructor</dt>
            <dd className="font-medium">{instructor.name}</dd>
          </div>
          {assignment && submission && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{assignment.title}</dt>
              <dd className="flex items-center gap-2 font-medium tabular-nums">
                {formatScore(attemptScore(last?.review), total)}
                <Link
                  href={itemHref(course.slug, { kind: 'assignment', slug: assignment.slug })}
                  className="font-normal text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Feedback
                </Link>
              </dd>
            </div>
          )}
        </dl>
      </article>

      <Section title="Revisit course materials">
        <ul className="flex flex-col divide-y rounded-lg border">
          {videoLessons.map((item) => (
            <li key={item.slug} className="flex items-center gap-3 px-4 py-2.5">
              <ItemIcon kind="lesson" format="video" className="size-4 text-muted-foreground" />
              <span className="flex-1 text-sm font-medium">{item.title}</span>
              <Link
                href={itemHref(course.slug, item)}
                className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                aria-label={`Play ${item.title}`}
              >
                <PlayIcon />
              </Link>
            </li>
          ))}
          {files.map((file) => (
            <li key={file.id}>
              <FileRow
                name={file.name}
                className="rounded-none border-0 bg-transparent"
                actions={<DownloadButton file={file} />}
              />
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  )
}

/** The files the given lessons hand out, once each. */
async function materialsOf(course: Course, lessons: PlacedItem[]): Promise<FileAsset[]> {
  const loaded = await Promise.all(
    lessons.map((item) => findLesson(course.slug, item.slug, { view: 'learning' })),
  )
  const blocks = loaded.flatMap((lesson) => lesson?.published?.blocks ?? [])
  const ids = [...new Set(blocks.flatMap((block) => (block.type === 'file' ? [block.fileId] : [])))]
  const files = await Promise.all(ids.map((id) => findFile(id)))
  return files.filter((file): file is FileAsset => Boolean(file))
}
