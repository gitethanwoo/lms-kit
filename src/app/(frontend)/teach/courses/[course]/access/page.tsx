import { PublishStateBadge } from '@/components/lms/status-badge'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { AccessRulesForm, type AccessLesson } from '@/components/teach/authoring/access-rules-form'
import { CourseNav } from '@/components/teach/authoring/course-nav'
import { EditorHeader } from '@/components/teach/authoring/editor-header'
import { courseCrumbs, instructorName, loadCourse } from '@/components/teach/authoring/load'
import { param, type ScreenProps } from '@/lms/page-props'
import { findLesson, getProgress, listRoster, outlineItems } from '@/lms/queries'

/** 08 · Sequence lessons. `?lesson=` picks the lesson to edit. */
export default async function LessonAccessPage({
  params,
  searchParams,
}: ScreenProps<{ course: string }>) {
  const { course, role, canEdit } = await loadCourse((await params).course)
  const requested = param((await searchParams).lesson)
  const instructor = await instructorName(course)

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

  const roster = await listRoster(course.slug)
  const learners = await Promise.all(
    roster.flatMap(({ status, person }) =>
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

  const initialLesson =
    lessons.find((lesson) => lesson.slug === requested)?.slug ??
    lessons.find((lesson) => lesson.release.type === 'after')?.slug ??
    lessons[0]?.slug
  const nav = <CourseNav course={course} active="access" />

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: 'Lesson access' })} />
      <Page>
        {initialLesson ? (
          <AccessRulesForm
            version={JSON.stringify(lessons)}
            courseSlug={course.slug}
            lessons={lessons}
            initialLesson={initialLesson}
            learners={learners}
            canEdit={canEdit}
            title={course.title}
            state={<PublishStateBadge state={course.state} hasDraft={course.hasDraft} />}
            nav={nav}
            notice={
              <AccessNotice role={role} canEdit={canEdit} canPublish instructor={instructor} />
            }
          />
        ) : (
          <>
            <EditorHeader
              title={course.title}
              state={<PublishStateBadge state={course.state} hasDraft={course.hasDraft} />}
              tabs={nav}
            />
            <p className="text-muted-foreground">
              Add a lesson to the outline to set access rules.
            </p>
          </>
        )}
      </Page>
    </>
  )
}
