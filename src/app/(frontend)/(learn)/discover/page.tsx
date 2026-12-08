import Link from 'next/link'

import { instructorOf } from '@/components/learn/course-data'
import { Photo } from '@/components/lms/photo'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { listCourses } from '@/lms/queries'

/** Course catalog: every published course. Public. */
export default async function DiscoverPage() {
  const courses = await Promise.all(
    (await listCourses({ view: 'learning' })).map(async (course) => ({
      course,
      instructor: await instructorOf(course),
    })),
  )

  return (
    <>
      <Topbar crumbs={[{ label: 'Discover' }]} />
      <Page>
        <PageHeader title="Discover" description="Courses open for enrollment." />
        {courses.length === 0 && (
          <p className="text-muted-foreground">No courses are open for enrollment yet.</p>
        )}
        <ul className="flex flex-col divide-y">
          {courses.map(({ course, instructor }) => (
            <li
              key={course.slug}
              className="grid gap-5 py-6 first:pt-0 sm:grid-cols-[minmax(0,16rem)_1fr] sm:gap-8"
            >
              {course.cover && (
                <Link href={`/discover/${course.slug}`} tabIndex={-1} aria-hidden>
                  <Photo image={course.cover} sizes="16rem" />
                </Link>
              )}
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl font-semibold tracking-tight">
                    <Link href={`/discover/${course.slug}`} className="hover:underline">
                      {course.title}
                    </Link>
                  </h2>
                  <p className="text-muted-foreground">With {instructor.name}</p>
                </div>
                <p>{course.summary}</p>
                <Link
                  href={`/discover/${course.slug}`}
                  className={buttonVariants({ variant: 'outline', className: 'w-fit' })}
                >
                  View course
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Page>
    </>
  )
}
