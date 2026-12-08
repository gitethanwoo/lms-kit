import { ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'

import { currentItem, itemHref } from '@/components/learn/course-data'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { formatDue, formatDuration, itemKindLabels } from '@/lms/format'
import {
  effectiveDue,
  findAssignment,
  findLesson,
  getProgress,
  getSubmission,
  learnerItems,
} from '@/lms/queries'
import { enrolledCourses, requireViewer } from '@/lms/viewer'

function dueLabel(due: string | undefined) {
  return due ? formatDue(due) : 'No due date'
}

/** 13 · Find the next task: the learner's home. */
export default async function MyLearningPage() {
  const viewer = await requireViewer('/learning')
  const learnerId = viewer.person.id
  const courses = await enrolledCourses(viewer)

  const continuing = await Promise.all(
    courses.map(async (course) => {
      const progress = await getProgress(learnerId, course.slug)
      const item = progress.completedAt ? undefined : currentItem(course, progress)
      const lesson =
        item?.kind === 'lesson'
          ? await findLesson(course.slug, item.slug, { view: 'learning' })
          : undefined
      return { course, progress, item, lesson }
    }),
  )

  const comingUp = (
    await Promise.all(
      courses.flatMap((course) =>
        learnerItems(course)
          .filter((item) => item.kind === 'assignment')
          .map(async (item) => {
            const assignment = await findAssignment(course.slug, item.slug, { view: 'learning' })
            if (!assignment) return []
            const submission = await getSubmission(assignment, learnerId)
            return [{ course, assignment, submission }]
          }),
      ),
    )
  )
    .flat()
    .filter(({ submission }) => submission.status !== 'graded')

  return (
    <>
      <Topbar crumbs={[{ label: 'My learning' }]} />
      <Page>
        <PageHeader title="My learning" />

        <Section title="Continue learning">
          <div className="flex flex-col gap-4">
            {continuing.length === 0 && (
              <p className="text-muted-foreground">
                You’re not enrolled in any courses yet.{' '}
                <Link href="/discover" className="underline underline-offset-4">
                  Discover a course
                </Link>
              </p>
            )}
            {continuing.map(({ course, progress, item, lesson }) => {
              const video = lesson?.published?.blocks.find((block) => block.type === 'video')
              const position =
                progress.current?.slug === item?.slug
                  ? progress.current?.positionSeconds
                  : undefined
              const items = learnerItems(course)
              const done = items.filter((entry) => progress.completed.includes(entry.slug)).length
              const courseHref = `/learning/${course.slug}`

              return (
                <article
                  key={course.slug}
                  className="grid items-center gap-5 rounded-lg border p-4 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,18rem)]"
                >
                  {course.cover ? (
                    <Photo image={course.cover} ratio="3/2" sizes="10rem" />
                  ) : (
                    <span />
                  )}
                  <div className="flex min-w-0 flex-col gap-3">
                    <h3 className="text-lg font-semibold tracking-tight">
                      <Link href={courseHref} className="hover:underline">
                        {course.title}
                      </Link>
                    </h3>
                    <div className="flex max-w-sm flex-col gap-1.5">
                      <Progress
                        aria-label={`${course.title} progress`}
                        value={items.length ? Math.round((done / items.length) * 100) : 0}
                      />
                      <span className="text-sm text-muted-foreground tabular-nums">
                        {progress.completedAt ? 'Complete' : `${done} of ${items.length} done`}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 rounded-md border bg-muted/40 p-3">
                    {item ? (
                      <>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-xs text-muted-foreground">
                            Up next · {itemKindLabels[item.kind]}
                          </span>
                          <span className="truncate font-medium">{item.title}</span>
                          {video?.type === 'video' && position !== undefined && (
                            <span className="text-xs text-muted-foreground tabular-nums">
                              Resume at {formatDuration(position)} of{' '}
                              {formatDuration(video.durationSeconds)}
                            </span>
                          )}
                        </div>
                        <Link href={itemHref(course.slug, item)} className={buttonVariants()}>
                          {position !== undefined ? 'Resume' : 'Continue'}
                        </Link>
                      </>
                    ) : (
                      <>
                        <span className="text-sm text-muted-foreground">
                          You finished this course.
                        </span>
                        <Link href={courseHref} className={buttonVariants({ variant: 'outline' })}>
                          View certificate
                        </Link>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </Section>

        <Section title="Coming up">
          {comingUp.length === 0 ? (
            <p className="text-muted-foreground">Nothing due.</p>
          ) : (
            <ul className="flex flex-col divide-y rounded-lg border">
              {comingUp.map(({ course, assignment, submission }) => (
                <li
                  key={assignment.slug}
                  className="relative flex items-center gap-4 px-4 py-3 hover:bg-muted/40"
                >
                  <ClipboardListIcon
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={itemHref(course.slug, { kind: 'assignment', slug: assignment.slug })}
                      className="font-medium after:absolute after:inset-0"
                    >
                      {assignment.title}
                    </Link>
                    <span className="text-sm text-muted-foreground">{course.title}</span>
                  </div>
                  {submission.status === 'not-started' ? (
                    <span className="text-sm text-muted-foreground">
                      {dueLabel(effectiveDue(assignment, submission))}
                    </span>
                  ) : (
                    <SubmissionStatusBadge status={submission.status} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
      </Page>
    </>
  )
}
