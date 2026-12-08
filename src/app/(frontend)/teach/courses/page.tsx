import { PencilLineIcon, SearchIcon } from 'lucide-react'
import Link from 'next/link'

import { LinkTabs } from '@/components/lms/link-tabs'
import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { draftCount, findOutlineItem, listCourses } from '@/lms/queries'

/** 01 · Resume work: the instructor's courses, filtered to ones with drafts. */
export default async function CoursesPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const view = param(query.view) === 'drafts' ? 'drafts' : 'all'
  const search = param(query.q)?.trim().toLowerCase() ?? ''

  const courses = listCourses()
    .filter((course) => view === 'all' || course.state === 'draft' || draftCount(course) > 0)
    .filter((course) => !search || course.title.toLowerCase().includes(search))

  return (
    <>
      <Topbar crumbs={[{ label: 'Courses', href: '/teach/courses' }, { label: 'My courses' }]} />
      <Page>
        <PageHeader
          title="My courses"
          actions={
            <Link href="/teach/courses/new" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              New course
            </Link>
          }
        >
          <form action="/teach/courses" role="search">
            {view === 'drafts' && <input type="hidden" name="view" value="drafts" />}
            <InputGroup className="h-10">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput name="q" defaultValue={search} placeholder="Find a course" aria-label="Find a course" />
            </InputGroup>
          </form>
          <LinkTabs
            label="Course filter"
            items={[
              { label: 'All courses', href: '/teach/courses', active: view === 'all' },
              { label: 'With drafts', href: '/teach/courses?view=drafts', active: view === 'drafts' },
            ]}
          />
        </PageHeader>

        {courses.length === 0 ? (
          <p className="text-muted-foreground">No courses match “{search}”.</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {courses.map((course) => {
              const drafts = draftCount(course)
              const lastEdited = course.lastEditedLesson
                ? findOutlineItem(course, course.lastEditedLesson)
                : undefined
              const status =
                course.state === 'draft'
                  ? 'Draft course'
                  : drafts > 0
                    ? `Published · ${plural(drafts, 'lesson draft')}`
                    : 'Published'

              return (
                <li key={course.slug} className="grid gap-5 py-6 first:pt-0 sm:grid-cols-[minmax(0,16rem)_1fr] sm:gap-8">
                  <Link href={`/teach/courses/${course.slug}/outline`} tabIndex={-1} aria-hidden>
                    {course.cover ? (
                      <Photo image={course.cover} sizes="16rem" />
                    ) : (
                      <PhotoPlaceholder label={`${course.title} has no cover`} />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-col gap-3">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-xl font-semibold tracking-tight">
                        <Link href={`/teach/courses/${course.slug}/outline`} className="hover:underline">
                          {course.title}
                        </Link>
                      </h2>
                      <p className="text-muted-foreground">{status}</p>
                    </div>
                    {lastEdited ? (
                      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted px-4 py-3">
                        <PencilLineIcon aria-hidden className="size-4 text-muted-foreground" />
                        <p className="flex-1 text-sm">
                          <span className="text-muted-foreground">Last edited: </span>
                          <span className="font-medium">{lastEdited.title}</span>
                        </p>
                        <Link
                          href={`/teach/courses/${course.slug}/lessons/${lastEdited.slug}`}
                          className={buttonVariants()}
                        >
                          Continue editing
                        </Link>
                      </div>
                    ) : (
                      <Link
                        href={`/teach/courses/${course.slug}/outline`}
                        className={buttonVariants({ variant: 'link', className: 'w-fit px-0' })}
                      >
                        Open outline
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Page>
    </>
  )
}
