import { CheckIcon, CircleIcon, LockIcon, PlayIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { at, currentItem, itemHref, itemProgress, LEARNER_ID } from '@/components/learn/course-data'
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
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import {
  attemptScore,
  currentRubric,
  findCourse,
  findLesson,
  getAssignment,
  getFile,
  getPersona,
  getProgress,
  getSubmission,
  latestAttempt,
  learnerItems,
  lockReason,
  rubricTotal,
} from '@/lms/queries'
import type { Course, LearnerProgress } from '@/lms/types'
import type { Moment } from '@/lms/demo/moments'

/** 12 · Enroll and start, and 18 · Course complete once every requirement is met. */
export default async function CourseHomePage({
  params,
  searchParams,
}: ScreenProps<{ course: string }>) {
  const { course: slug } = await params
  const query = await searchParams
  const moment = await momentFrom(searchParams, 'watching')
  const course = findCourse(slug, { moment })
  if (!course || course.state !== 'published') notFound()

  const progress = getProgress(LEARNER_ID, course.slug, { moment })
  const crumbs = [{ label: 'My learning', href: at('/learning', moment) }, { label: course.title }]

  return (
    <>
      <Topbar crumbs={crumbs} />
      {progress.completedAt ? (
        <CourseComplete course={course} moment={moment} />
      ) : (
        <CourseHome
          course={course}
          progress={progress}
          moment={moment}
          welcome={param(query.welcome) === '1'}
        />
      )}
    </>
  )
}

function CourseHome({
  course,
  progress,
  moment,
  welcome,
}: {
  course: Course
  progress: LearnerProgress
  moment: Moment
  welcome: boolean
}) {
  const learner = getPersona('learner')
  const next = currentItem(course, progress)
  const nextLesson = next?.kind === 'lesson' ? findLesson(course.slug, next.slug) : undefined
  const isFirst = progress.completed.length === 0
  const items = learnerItems(course)

  return (
    <Page>
      <PageHeader title={course.title}>
        {welcome && (
          <Notice tone="success" title="Invitation accepted" live>
            You’re enrolled, {learner.firstName}.
          </Notice>
        )}
      </PageHeader>

      {next && (
        <article className="grid gap-5 rounded-lg border p-4 sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-6">
          {course.cover && <Photo image={course.cover} sizes="14rem" />}
          <div className="flex min-w-0 flex-col justify-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">
                {isFirst ? 'First lesson' : 'Up next'}
              </p>
              <h2 className="text-xl font-semibold tracking-tight">{next.title}</h2>
              {nextLesson && <p className="text-muted-foreground">{nextLesson.intro}</p>}
            </div>
            <Link
              href={at(itemHref(course.slug, next), moment)}
              className={buttonVariants({ size: 'lg' })}
            >
              {isFirst ? 'Start first lesson' : 'Continue'}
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
                const href = at(itemHref(course.slug, item), moment)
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
                    <ItemState course={course} item={item} state={state} moment={moment} />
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

function ItemState({
  course,
  item,
  state,
  moment,
}: {
  course: Course
  item: { kind: string; slug: string }
  state: ReturnType<typeof itemProgress>
  moment: Moment
}) {
  if (item.kind === 'assignment' && state !== 'completed') {
    const submission = getSubmission(item.slug, LEARNER_ID, { moment })
    if (submission.status !== 'not-started')
      return <SubmissionStatusBadge status={submission.status} />
    return (
      <span className="text-sm text-muted-foreground">
        {formatDue(getAssignment(course.slug, item.slug).dueAt)}
      </span>
    )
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

function CourseComplete({ course, moment }: { course: Course; moment: Moment }) {
  const learner = getPersona('learner')
  const items = learnerItems(course)
  const finalItem = [...items].reverse().find((item) => item.kind === 'assignment')
  const assignment = finalItem && getAssignment(course.slug, finalItem.slug)
  const submission = finalItem && getSubmission(finalItem.slug, LEARNER_ID, { moment })
  const last = submission && latestAttempt(submission)
  const total = assignment ? rubricTotal(currentRubric(assignment).criteria) : 0

  // Materials learners can open again: published video lessons and the files they hand out.
  const videoLessons = items.filter((item) => item.kind === 'lesson' && item.format === 'video')
  const fileIds = [
    ...new Set(
      videoLessons.flatMap(
        (item) =>
          findLesson(course.slug, item.slug)
            ?.published?.blocks.filter((block) => block.type === 'file')
            .map((block) => (block.type === 'file' ? block.fileId : '')) ?? [],
      ),
    ),
  ]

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
              href={at(
                itemHref(course.slug, { kind: 'assignment', slug: assignment.slug }),
                moment,
              )}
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
                href={at(itemHref(course.slug, item), moment)}
                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                aria-label={`Play ${item.title}`}
              >
                <PlayIcon />
              </Link>
            </div>
          ))}
          {fileIds.map((id) => {
            const file = getFile(id)
            return (
              <FileRow
                key={id}
                name={file.name}
                className="bg-transparent"
                actions={<DownloadButton fileName={file.name} />}
              />
            )
          })}
        </div>
      </Section>
    </Page>
  )
}
