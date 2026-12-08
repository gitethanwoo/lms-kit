import { ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'

import {
  at,
  currentItem,
  enrolledCourses,
  itemHref,
  LEARNER_ID,
} from '@/components/learn/course-data'
import { Photo } from '@/components/lms/photo'
import { SubmissionStatusBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { formatDue, formatDuration } from '@/lms/format'
import { momentFrom, type ScreenProps } from '@/lms/page-props'
import { findLesson, getAssignment, getProgress, getSubmission, learnerItems } from '@/lms/queries'

/** 13 · Find the next task: the learner's home. */
export default async function MyLearningPage({ searchParams }: ScreenProps) {
  const moment = await momentFrom(searchParams, 'watching')
  const courses = enrolledCourses(moment)

  const continuing = courses.map((course) => {
    const progress = getProgress(LEARNER_ID, course.slug, { moment })
    return {
      course,
      progress,
      item: progress.completedAt ? undefined : currentItem(course, progress),
    }
  })

  const comingUp = courses.flatMap((course) =>
    learnerItems(course)
      .filter((item) => item.kind === 'assignment')
      .map((item) => ({
        course,
        assignment: getAssignment(course.slug, item.slug),
        submission: getSubmission(item.slug, LEARNER_ID, { moment }),
      }))
      .filter(({ submission }) => submission.status !== 'graded'),
  )

  return (
    <>
      <Topbar crumbs={[{ label: 'My learning' }]} />
      <Page>
        <PageHeader title="My learning" />

        <Section title="Continue learning">
          <div className="flex flex-col gap-4">
            {continuing.map(({ course, progress, item }) => {
              const lesson =
                item?.kind === 'lesson' ? findLesson(course.slug, item.slug) : undefined
              const video = lesson?.published?.blocks.find((block) => block.type === 'video')
              const position =
                progress.current?.slug === item?.slug
                  ? progress.current?.positionSeconds
                  : undefined
              const href = at(
                item ? itemHref(course.slug, item) : `/learning/${course.slug}`,
                moment,
              )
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
                        value={Math.round((progress.completed.length / total) * 100)}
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
                      <span className="text-sm">{formatDue(assignment.dueAt)}</span>
                    ) : (
                      <SubmissionStatusBadge status={submission.status} />
                    )}
                    <Link
                      href={at(
                        itemHref(course.slug, { kind: 'assignment', slug: assignment.slug }),
                        moment,
                      )}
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
