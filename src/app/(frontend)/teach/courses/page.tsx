import { PencilLineIcon, PlusIcon, SearchIcon } from 'lucide-react'
import Link from 'next/link'

import { LinkTabs } from '@/components/lms/link-tabs'
import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { PublishStateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { canCreateCourses } from '@/lms/commands/authoring'
import { plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { draftCount, findOutlineItem, outlineItems } from '@/lms/queries'
import { courseRole, requireTeacher, teachingCourses } from '@/lms/viewer'

/**
 * 01 · Resume work: the courses the viewer teaches as a grid of cards, each
 * with its status and a way back into the lesson last edited.
 */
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
      <Topbar crumbs={[{ label: 'Courses' }]} />
      <Page>
        <PageHeader
          title="Courses"
          actions={
            canCreateCourses(viewer) && (
              <Link href="/teach/courses/new" className={buttonVariants({ size: 'lg' })}>
                <PlusIcon data-icon="inline-start" />
                New course
              </Link>
            )
          }
        />
        <div className="flex flex-wrap items-end justify-between gap-4 border-b">
          <LinkTabs
            label="Course filter"
            className="border-b-0"
            items={[
              { label: 'All courses', href: '/teach/courses', active: view === 'all' },
              {
                label: 'With drafts',
                href: '/teach/courses?view=drafts',
                active: view === 'drafts',
              },
            ]}
          />
          <form action="/teach/courses" role="search" className="mb-2 w-full sm:w-64">
            {view === 'drafts' && <Input type="hidden" name="view" value="drafts" />}
            <InputGroup>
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
        </div>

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
          <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {courses.map((course) => {
              const drafts = draftCount(course)
              const role = courseRole(viewer, course.slug)
              const items = outlineItems(course).filter((item) => item.state !== 'archived')
              const lastEdited =
                course.lastEditedLesson && role !== 'grader'
                  ? findOutlineItem(course, course.lastEditedLesson)
                  : undefined
              const outline = `/teach/courses/${course.slug}/outline`

              return (
                <li
                  key={course.slug}
                  className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
                >
                  {course.cover ? (
                    <Photo
                      image={course.cover}
                      sizes="(min-width: 1280px) 25vw, 50vw"
                      className="rounded-none"
                    />
                  ) : (
                    <PhotoPlaceholder label="No cover" className="rounded-none border-0 border-b" />
                  )}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h2 className="font-semibold tracking-tight">
                      <Link href={outline} className="after:absolute after:inset-0">
                        {course.title}
                      </Link>
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <PublishStateBadge
                        state={course.state}
                        hasDraft={course.state === 'published' && (drafts > 0 || course.hasDraft)}
                      />
                      <span className="text-sm text-muted-foreground">
                        {plural(items.length, 'item')}
                        {drafts > 0 && ` · ${plural(drafts, 'draft')}`}
                        {role === 'editor' && ' · Editor'}
                        {role === 'grader' && ' · Grader'}
                      </span>
                    </div>
                  </div>
                  <div className="relative flex min-h-12 items-center gap-2 border-t px-4 py-2 text-sm">
                    {lastEdited ? (
                      <>
                        <PencilLineIcon
                          aria-hidden
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                        <span className="min-w-0 flex-1 truncate text-muted-foreground">
                          Last edited <span className="text-foreground">{lastEdited.title}</span>
                        </span>
                        <Link
                          href={`/teach/courses/${course.slug}/lessons/${lastEdited.slug}`}
                          className={buttonVariants({
                            variant: 'outline',
                            size: 'sm',
                            className: 'relative z-10',
                          })}
                        >
                          Continue
                        </Link>
                      </>
                    ) : (
                      <span className="text-muted-foreground">
                        {course.state === 'draft' ? 'Not published yet' : 'No unpublished edits'}
                      </span>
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
