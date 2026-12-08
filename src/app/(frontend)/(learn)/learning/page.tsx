import { ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'

import { currentItem, itemHref } from '@/components/learn/course-data'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { formatDue, formatDuration } from '@/lms/format'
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
              const href = item ? itemHref(course.slug, item) : `/learning/${course.slug}`
              const total = learnerItems(course).length

              return (
                <article
                  key={course.slug}
                  className="grid gap-5 rounded-lg border p-4 sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-6"
                >
                  {course.cover && <Photo image={course.cover} sizes="14rem" />}
                  <div className="flex min-w-0 flex-col justify-center gap-3">
                    <div className="flex flex-col gap-1">
                      <h3 className="text-lg font-semibold tracking-tight">{course.title}</h3>
                      <p className="text-muted-foreground">
                        {item ? item.title : 'Course complete'}
                      </p>
                    </div>
                    {video && video.type === 'video' && position !== undefined ? (
                      <Progress
                        aria-label={`${item?.title} progress`}
                        value={Math.round((position / video.durationSeconds) * 100)}
                      />
                    ) : (
                      <Progress
                        aria-label={`${course.title} progress`}
                        value={total ? Math.round((progress.completed.length / total) * 100) : 0}
                      />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-muted-foreground">
                        {position !== undefined
                          ? `Resume at ${formatDuration(position)}`
                          : `${progress.completed.length} of ${total} complete`}
                      </p>
                      <Link href={href} className={buttonVariants({ size: 'lg' })}>
                        {item
                          ? item.kind === 'lesson'
                            ? 'Continue lesson'
                            : `Continue ${item.kind}`
                          : 'View course'}
                      </Link>
                    </div>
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
            <ul className="flex flex-col divide-y border-y">
              {comingUp.map(({ course, assignment, submission }) => (
                <li
                  key={assignment.slug}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <ClipboardListIcon
                      aria-hidden
                      className="size-5 shrink-0 text-muted-foreground"
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium">{assignment.title}</span>
                      <span className="text-sm text-muted-foreground">{course.title}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 pl-9 sm:pl-0">
                    {submission.status === 'not-started' ? (
                      <span className="text-sm">
                        {dueLabel(effectiveDue(assignment, submission))}
                      </span>
                    ) : (
                      <SubmissionStatusBadge status={submission.status} />
                    )}
                    <Link
                      href={itemHref(course.slug, { kind: 'assignment', slug: assignment.slug })}
                      className={buttonVariants({ variant: 'outline' })}
                    >
                      View assignment
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </Page>
    </>
  )
}
