import { AccessRulesForm, type AccessLesson } from '@/components/teach/authoring/access-rules-form'
import { CourseNav } from '@/components/teach/authoring/course-nav'
import { courseCrumbs, loadCourse } from '@/components/teach/authoring/load'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import type { Moment } from '@/lms/demo/moments'
import { param, type ScreenProps } from '@/lms/page-props'
import { findLesson, getProgress, listRoster, outlineItems } from '@/lms/queries'

/** Preview dates, each tied to a point on the demo journey. */
const previewDates: { value: string; label: string; moment: Moment }[] = [
  { value: '2026-12-08', label: 'Dec 8, 2026', moment: 'watching' },
  { value: '2026-12-10', label: 'Dec 10, 2026', moment: 'submitted' },
]

/** 08 · Sequence lessons. `?lesson=` picks the lesson to edit. */
export default async function LessonAccessPage({ params, searchParams }: ScreenProps<{ course: string }>) {
  const course = loadCourse((await params).course)
  const requested = param((await searchParams).lesson)

  const lessons: AccessLesson[] = outlineItems(course)
    .filter((item) => item.kind === 'lesson' && item.state !== 'archived')
    .flatMap((item) => {
      const lesson = findLesson(course.slug, item.slug)
      return lesson
        ? [{ slug: lesson.slug, title: lesson.title, format: lesson.format, release: lesson.release, completion: lesson.completion }]
        : []
    })

  const learners = listRoster(course.slug)
    .filter((entry) => entry.status === 'enrolled')
    .map(({ person }) => ({
      id: person.id,
      name: person.name,
      initials: person.initials,
      completedAsOf: Object.fromEntries(
        previewDates.map((date) => [date.value, getProgress(person.id, course.slug, { moment: date.moment }).completed]),
      ),
    }))

  const initialLesson =
    lessons.find((lesson) => lesson.slug === requested)?.slug ??
    lessons.find((lesson) => lesson.release.type === 'after')?.slug ??
    lessons[0]?.slug

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: 'Lesson access' })} />
      <Page width="wide">
        {initialLesson ? (
          <AccessRulesForm
            lessons={lessons}
            initialLesson={initialLesson}
            learners={learners}
            dates={previewDates.map(({ value, label }) => ({ value, label }))}
            nav={<CourseNav course={course} active="access" />}
          />
        ) : (
          <>
            <CourseNav course={course} active="access" />
            <p className="text-muted-foreground">Add a lesson to the outline to set access rules.</p>
          </>
        )}
      </Page>
    </>
  )
}
