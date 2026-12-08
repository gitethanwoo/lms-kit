import { CheckIcon, CircleIcon, LockIcon, PlayIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { currentItem, itemHref, itemProgress } from '@/components/learn/course-data'
import { DownloadButton } from '@/components/learn/download-button'
import { FileRow } from '@/components/lms/file-row'
import { ItemIcon } from '@/components/lms/item-icon'
import { Notice } from '@/components/lms/notice'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { formatDue, formatScore } from '@/lms/format'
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
        <CourseComplete course={course} learner={viewer.person} />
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
  const states = await Promise.all(
    items.map((item) => itemState(course, item, progress, learner.id)),
  )
  const stateOf = new Map(items.map((item, index) => [item.slug, states[index]]))

  return (
    <Page>
      <PageHeader title={course.title}>
        {welcome === 'invited' && (
          <Notice tone="success" title="Invitation accepted" live>
            You’re enrolled, {learner.firstName}.
          </Notice>
        )}
        {welcome === 'enrolled' && (
          <Notice tone="success" title={`You’re enrolled, ${learner.firstName}.`} live />
        )}
      </PageHeader>

      {next && (
        <article className="grid gap-5 rounded-lg border p-4 sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-6">
          {course.cover && <Photo image={course.cover} sizes="14rem" />}
          <div className="flex min-w-0 flex-col justify-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">
                {isFirst ? `First ${next.kind}` : 'Up next'}
              </p>
              <h2 className="text-xl font-semibold tracking-tight">{next.title}</h2>
              {nextLesson && <p className="text-muted-foreground">{nextLesson.intro}</p>}
            </div>
            <Link href={itemHref(course.slug, next)} className={buttonVariants({ size: 'lg' })}>
              {isFirst ? `Start first ${next.kind}` : 'Continue'}
            </Link>
          </div>
        </article>
      )}

      {course.modules.map((module) => {
        const moduleItems = items.filter((item) => item.moduleNumber === module.number)
        if (moduleItems.length === 0) return null
        return (
          <Section key={module.id} title={module.title} description={`Module ${module.number}`}>
            <ol className="flex flex-col divide-y border-y">
              {moduleItems.map((item) => {
                const state = itemProgress(course, item, progress)
                const reason = lockReason(course, item, progress)
                const href = itemHref(course.slug, item)
                return (
                  <li key={item.slug} className="flex items-center gap-4 py-3">
                    <ItemIcon
                      kind={item.kind}
                      format={item.format}
                      className="size-5 shrink-0 text-muted-foreground"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      {state === 'locked' ? (
                        <span className="text-muted-foreground">{item.title}</span>
                      ) : (
                        <Link href={href} className="font-medium hover:underline">
                          {item.title}
                        </Link>
                      )}
                      {reason && <span className="text-sm text-muted-foreground">{reason}</span>}
                    </div>
                    {stateOf.get(item.slug)}
                  </li>
                )
              })}
            </ol>
          </Section>
        )
      })}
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

async function CourseComplete({ course, learner }: { course: Course; learner: Person }) {
  const items = learnerItems(course)
  const finalItem = [...items].reverse().find((item) => item.kind === 'assignment')
  const assignment = finalItem
    ? await findAssignment(course.slug, finalItem.slug, { view: 'learning' })
    : undefined
  const submission = assignment ? await getSubmission(assignment, learner.id) : undefined
  const last = submission && latestAttempt(submission)
  const total = assignment ? rubricTotal(currentRubric(assignment).criteria) : 0

  // Materials learners can open again: published video lessons and the files they hand out.
  const videoLessons = items.filter((item) => item.kind === 'lesson' && item.format === 'video')
  const files = await materialsOf(course, videoLessons)

  return (
    <Page>
      <PageHeader title="Course complete" />

      <article className="grid gap-5 sm:grid-cols-[minmax(0,20rem)_1fr] sm:items-center sm:gap-8">
        {course.cover && <Photo image={course.cover} ratio="21/9" sizes="20rem" />}
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight">{course.title}</h2>
          <p className="text-muted-foreground">{learner.name}</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-medium">
            <CheckIcon aria-hidden className="size-4" />
            All requirements met
          </p>
        </div>
      </article>

      {assignment && submission && (
        <Section title="Final assignment">
          <div className="flex flex-wrap items-center gap-4 border-y py-4">
            <ItemIcon kind="assignment" className="size-5 text-muted-foreground" />
            <span className="flex-1 font-medium">{assignment.title}</span>
            <SubmissionStatusBadge status={submission.status} />
            <span className="tabular-nums">{formatScore(attemptScore(last?.review), total)}</span>
            <Link
              href={itemHref(course.slug, { kind: 'assignment', slug: assignment.slug })}
              className={buttonVariants({ variant: 'outline' })}
            >
              View feedback
            </Link>
          </div>
        </Section>
      )}

      <Section title="Revisit course materials">
        <div className="flex flex-col gap-2">
          {videoLessons.map((item) => (
            <div key={item.slug} className="flex items-center gap-3 rounded-lg border px-4 py-3">
              <ItemIcon kind="lesson" format="video" className="size-5 text-muted-foreground" />
              <span className="flex-1 text-sm font-medium">{item.title}</span>
              <Link
                href={itemHref(course.slug, item)}
                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                aria-label={`Play ${item.title}`}
              >
                <PlayIcon />
              </Link>
            </div>
          ))}
          {files.map((file) => (
            <FileRow
              key={file.id}
              name={file.name}
              className="bg-transparent"
              actions={<DownloadButton file={file} />}
            />
          ))}
        </div>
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
