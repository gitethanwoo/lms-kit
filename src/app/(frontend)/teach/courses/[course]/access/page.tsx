import { ChevronRightIcon } from 'lucide-react'
import Link from 'next/link'

import { ItemIcon } from '@/components/lms/item-icon'
import { RouteSheet } from '@/components/lms/route-sheet'
import { PublishStateBadge } from '@/components/lms/status-badge'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { CourseNav } from '@/components/teach/authoring/course-nav'
import { EditorHeader } from '@/components/teach/authoring/editor-header'
import {
  LessonAccessForm,
  type AccessLesson,
} from '@/components/teach/authoring/lesson-access-form'
import { courseCrumbs, instructorName, loadCourse } from '@/components/teach/authoring/load'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { completionRuleLabels } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { findLesson, getProgress, listRoster, outlineItems } from '@/lms/queries'
import { cn } from '@/lib/utils'

/** 08 · Sequence lessons: every lesson's rules in one list. `?lesson=` edits one in a sheet. */
export default async function LessonAccessPage({
  params,
  searchParams,
}: ScreenProps<{ course: string }>) {
  const { course, role, canEdit } = await loadCourse((await params).course)
  const requested = param((await searchParams).lesson)
  const instructor = await instructorName(course)
  const baseHref = `/teach/courses/${course.slug}/access`

  const found = await Promise.all(
    outlineItems(course)
      .filter((item) => item.kind === 'lesson' && item.state !== 'archived')
      .map((item) => findLesson(course.slug, item.slug)),
  )
  const lessons: AccessLesson[] = found.flatMap((lesson) =>
    lesson
      ? [
          {
            id: lesson.id,
            slug: lesson.slug,
            title: lesson.title,
            format: lesson.format,
            release: lesson.release,
            completion: lesson.completion,
          },
        ]
      : [],
  )
  const unlocks = (lesson: (typeof lessons)[number]) => {
    if (lesson.release.type !== 'after') return 'When the course starts'
    const { lessonSlug } = lesson.release
    const before = lessons.find((other) => other.slug === lessonSlug)
    return before ? `After ${before.title}` : 'After an archived lesson'
  }
  const selected = lessons.find((lesson) => lesson.slug === requested)

  const learners = selected
    ? await Promise.all(
        (await listRoster(course.slug)).flatMap(({ status, person }) =>
          status === 'enrolled' && person
            ? [
                getProgress(person.id, course.slug).then(({ completed }) => ({
                  id: person.id,
                  name: person.name,
                  initials: person.initials,
                  completed,
                })),
              ]
            : [],
        ),
      )
    : []

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: 'Lesson access' })} />
      <Page>
        <EditorHeader
          title={course.title}
          state={<PublishStateBadge state={course.state} hasDraft={course.hasDraft} />}
          tabs={<CourseNav course={course} active="access" />}
          previewHref={`/discover/${course.slug}`}
        />
        <AccessNotice role={role} canEdit={canEdit} canPublish instructor={instructor} />

        {lessons.length === 0 ? (
          <p className="text-muted-foreground">Add a lesson to the outline to set access rules.</p>
        ) : (
          <Table className="sm:min-w-xl">
            <TableHeader>
              <TableRow>
                <TableHead>Lesson</TableHead>
                <TableHead className="hidden sm:table-cell">Unlocks</TableHead>
                <TableHead className="hidden sm:table-cell">Counts as done when</TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">Edit</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lessons.map((lesson) => (
                <TableRow
                  key={lesson.slug}
                  className={cn(
                    'relative',
                    lesson.slug === selected?.slug && 'bg-muted/60 hover:bg-muted/60',
                  )}
                >
                  <TableCell className="py-3 whitespace-normal sm:whitespace-nowrap">
                    <Link
                      href={`${baseHref}?lesson=${lesson.slug}`}
                      scroll={false}
                      className="flex items-center gap-3 font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                    >
                      <ItemIcon
                        kind="lesson"
                        format={lesson.format}
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                      {lesson.title}
                    </Link>
                    <dl className="mt-1 ml-7 grid grid-cols-[auto_1fr] gap-x-2 text-muted-foreground sm:hidden">
                      <dt>Unlocks</dt>
                      <dd>{unlocks(lesson)}</dd>
                      <dt>Done when</dt>
                      <dd>{completionRuleLabels[lesson.completion]}</dd>
                    </dl>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {unlocks(lesson)}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {completionRuleLabels[lesson.completion]}
                  </TableCell>
                  <TableCell>
                    <ChevronRightIcon aria-hidden className="size-4 text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <p className="text-sm text-muted-foreground">
          Rules save with each lesson’s draft. Learners get them when the lesson is published.
        </p>
      </Page>

      {selected && (
        <RouteSheet closeHref={baseHref} title={selected.title} description="Access rules">
          <LessonAccessForm
            key={selected.slug}
            courseSlug={course.slug}
            lesson={selected}
            others={lessons.filter((lesson) => lesson.slug !== selected.slug)}
            learners={learners}
            canEdit={canEdit}
            closeHref={baseHref}
          />
        </RouteSheet>
      )}
    </>
  )
}
