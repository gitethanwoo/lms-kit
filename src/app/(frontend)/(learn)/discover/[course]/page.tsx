import Link from 'next/link'
import { notFound } from 'next/navigation'

import { EnrollButton } from '@/components/learn/action-buttons'
import { instructorOf } from '@/components/learn/course-data'
import { CourseLanding } from '@/components/learn/course-landing'
import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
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

  const wide = cn(buttonVariants({ size: 'lg' }), 'w-full')
  let join: React.ReactNode
  if (enrolled) {
    join = (
      <Link href={`/learning/${course.slug}`} className={wide}>
        Go to course
      </Link>
    )
  } else if (viewer) {
    join = <EnrollButton courseSlug={course.slug} wide />
  } else {
    join = (
      <Link
        href={`/sign-in?returnTo=${encodeURIComponent(`/discover/${course.slug}`)}`}
        className={wide}
      >
        Join course
      </Link>
    )
  }

  const modules = course.modules.map((module) => ({
    id: module.id,
    number: module.number,
    title: module.title,
    items: visible.filter((item) => item.moduleNumber === module.number),
  }))

  return (
    <>
      <Topbar crumbs={[{ label: 'Discover', href: '/discover' }, { label: course.title }]} />
      <Page>
        <CourseLanding
          title={course.title}
          summary={course.summary}
          instructor={instructor.name}
          outcomes={course.outcomes}
          prerequisite={course.prerequisite}
          modules={modules}
          join={join}
          cover={
            course.cover ? (
              <Photo
                image={course.cover}
                ratio="3/2"
                priority
                sizes="(min-width: 1024px) 22rem, 100vw"
                className="rounded-none"
              />
            ) : (
              <PhotoPlaceholder label="No cover" className="rounded-none border-0 border-b" />
            )
          }
        />
      </Page>
    </>
  )
}
