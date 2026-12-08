import Link from 'next/link'
import { notFound } from 'next/navigation'

import { EnrollButton } from '@/components/learn/action-buttons'
import { instructorOf } from '@/components/learn/course-data'
import { Photo } from '@/components/lms/photo'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { plural } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import { findCourse, learnerItems } from '@/lms/queries'
import { getViewer, isEnrolled } from '@/lms/viewer'

/** 11 · Discover a course: the public course page. */
export default async function CourseLandingPage({ params }: ScreenProps<{ course: string }>) {
  const { course: slug } = await params
  const course = await findCourse(slug, { view: 'learning' })
  if (!course) notFound()

  const viewer = await getViewer()
  const enrolled = viewer ? await isEnrolled(viewer, course.slug) : false
  const instructor = await instructorOf(course)
  const visible = learnerItems(course)

  let join: React.ReactNode
  if (enrolled) {
    join = (
      <Link href={`/learning/${course.slug}`} className={buttonVariants({ size: 'lg' })}>
        Go to course
      </Link>
    )
  } else if (viewer) {
    join = <EnrollButton courseSlug={course.slug} />
  } else {
    join = (
      <Link
        href={`/sign-in?returnTo=${encodeURIComponent(`/discover/${course.slug}`)}`}
        className={buttonVariants({ size: 'lg' })}
      >
        Join course
      </Link>
    )
  }

  return (
    <>
      <Topbar crumbs={[{ label: 'Discover', href: '/discover' }, { label: course.title }]} />
      <Page>
        <PageHeader title={course.title} description={`With ${instructor.name}`} />

        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="flex flex-col items-start gap-6">
            <p className="text-xl text-pretty">{course.summary}</p>
            {join}
          </div>
          {course.cover && (
            <Photo image={course.cover} priority sizes="(min-width: 1024px) 40vw, 100vw" />
          )}
        </div>

        <div className="grid gap-8 border-t pt-8 md:grid-cols-2">
          <Section title="What you’ll learn">
            <ul className="flex flex-col gap-2">
              {course.outcomes.map((outcome) => (
                <li key={outcome} className="flex gap-3">
                  <span
                    aria-hidden
                    className="mt-2.5 size-1.5 shrink-0 rounded-full bg-foreground"
                  />
                  {outcome}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Course outline">
            <ul className="flex flex-col divide-y rounded-lg border">
              {course.modules.map((module) => {
                const count = visible.filter((item) => item.moduleNumber === module.number).length
                return (
                  <li key={module.id} className="flex items-baseline gap-4 px-4 py-3">
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {module.number}
                    </span>
                    <span className="flex-1 font-medium">{module.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {count > 0 ? plural(count, 'item') : 'Coming soon'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </Section>
        </div>

        <p className="text-sm text-muted-foreground">{course.prerequisite}</p>
      </Page>
    </>
  )
}
