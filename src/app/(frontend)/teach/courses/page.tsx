import { PencilLineIcon, SearchIcon } from 'lucide-react'
import Link from 'next/link'

import { LinkTabs } from '@/components/lms/link-tabs'
import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { canCreateCourses } from '@/lms/commands/authoring'
import { plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { draftCount, findOutlineItem } from '@/lms/queries'
import { courseRole, requireTeacher, teachingCourses } from '@/lms/viewer'
import { Input } from '@/components/ui/input'

/** 01 · Resume work: the courses the viewer teaches, filtered to ones with drafts. */
export default async function CoursesPage({ searchParams }: ScreenProps) {
  const viewer = await requireTeacher()
  const query = await searchParams
  const view = param(query.view) === 'drafts' ? 'drafts' : 'all'
  const search = param(query.q)?.trim().toLowerCase() ?? ''

  const all = await teachingCourses(viewer)
  const courses = all
    .filter((course) => view === 'all' || course.state === 'draft' || draftCount(course) > 0)
    .filter((course) => !search || course.title.toLowerCase().includes(search))

  return (
    <>
      <Topbar crumbs={[{ label: 'Courses', href: '/teach/courses' }, { label: 'My courses' }]} />
      <Page>
        <PageHeader
          title="My courses"
          actions={
            canCreateCourses(viewer) && (
              <Link
                href="/teach/courses/new"
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                New course
              </Link>
            )
          }
        >
          <form action="/teach/courses" role="search">
            {view === 'drafts' && <Input type="hidden" name="view" value="drafts" />}
            <InputGroup className="h-10">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                name="q"
                defaultValue={search}
                placeholder="Find a course"
                aria-label="Find a course"
              />
            </InputGroup>
          </form>
          <LinkTabs
            label="Course filter"
            items={[
              { label: 'All courses', href: '/teach/courses', active: view === 'all' },
              {
                label: 'With drafts',
                href: '/teach/courses?view=drafts',
                active: view === 'drafts',
              },
            ]}
          />
        </PageHeader>

        {courses.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {search
                  ? `No courses match “${search}”`
                  : view === 'drafts'
                    ? 'No drafts waiting'
                    : 'No courses yet'}
              </EmptyTitle>
              <EmptyDescription>
                {search
                  ? 'Try another word from the course title.'
                  : view === 'drafts'
                    ? 'Every course you teach is published with no unpublished changes.'
                    : 'Courses you create or are added to appear here.'}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col divide-y">
            {courses.map((course) => {
              const drafts = draftCount(course)
              const role = courseRole(viewer, course.slug)
              const lastEdited = course.lastEditedLesson
                ? findOutlineItem(course, course.lastEditedLesson)
                : undefined
              const status =
                course.state === 'draft'
                  ? 'Draft course'
                  : drafts > 0
                    ? `Published · ${plural(drafts, 'draft')}`
                    : course.hasDraft
                      ? 'Published · course page or outline changes in draft'
                      : 'Published'
              const outline = `/teach/courses/${course.slug}/outline`

              return (
                <li
                  key={course.slug}
                  className="grid gap-5 py-6 first:pt-0 sm:grid-cols-[minmax(0,16rem)_1fr] sm:gap-8"
                >
                  <Link href={outline} tabIndex={-1} aria-hidden>
                    {course.cover ? (
                      <Photo image={course.cover} sizes="16rem" />
                    ) : (
                      <PhotoPlaceholder label={`${course.title} has no cover`} />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-col gap-3">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-xl font-semibold tracking-tight">
                        <Link href={outline} className="hover:underline">
                          {course.title}
                        </Link>
                      </h2>
                      <p className="text-muted-foreground">
                        {status}
                        {role === 'editor' && ' · You’re an editor'}
                        {role === 'grader' && ' · You’re a grader'}
                      </p>
                    </div>
                    {lastEdited && role !== 'grader' ? (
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
                        href={outline}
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
