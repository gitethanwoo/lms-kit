import { notFound } from 'next/navigation'

import LessonEditorPage from '@/app/(frontend)/teach/courses/[course]/lessons/[lesson]/page'
import { RouteDialog } from '@/components/lms/route-dialog'
import { coursePath, loadLesson } from '@/components/teach/authoring/load'
import { ReplaceFileForm } from '@/components/teach/authoring/replace-file-form'
import { param, type ScreenProps } from '@/lms/page-props'
import { findFile, lessonsUsingFile } from '@/lms/queries'
import type { LessonBlock } from '@/lms/types'
import { can } from '@/lms/viewer'

type Params = { course: string; lesson: string }

/**
 * 06 · Replace media, as a dialog over the lesson editor. `?file=` is the document to replace; `?state=interrupted`
 * opens on an upload that didn't finish.
 */
export default async function ReplaceFilePage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const query = await searchParams
  const { viewer, course, lesson, canEdit } = await loadLesson(courseSlug, lessonSlug)

  const published = lesson.published?.blocks ?? []
  const draft = lesson.draft?.blocks ?? published
  const fileIds = [...published, ...draft].flatMap((block) =>
    block.type === 'file' ? [block.fileId] : [],
  )
  const fileId = param(query.file) ?? fileIds[0]
  if (!fileId || !fileIds.includes(fileId)) notFound()
  const current = (await findFile(fileId)) ?? notFound()

  // The draft may already have swapped this file for another one.
  const fileBlock = (blocks: LessonBlock[], id: string) =>
    blocks.find((block) => block.id === id && block.type === 'file')
  const shownIn = published.find((block) => block.type === 'file' && block.fileId === fileId)
  const swapped = shownIn ? fileBlock(draft, shownIn.id) : undefined
  const pending =
    swapped?.type === 'file' && swapped.fileId !== fileId
      ? await findFile(swapped.fileId)
      : undefined

  const others = (await lessonsUsingFile(fileId)).filter(
    (other) =>
      !(other.courseSlug === course.slug && other.slug === lesson.slug) &&
      can(viewer, other.courseSlug, 'editContent'),
  )
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`

  return (
    <>
      <LessonEditorPage params={params} searchParams={Promise.resolve({})} />
      <RouteDialog
        closeHref={lessonHref}
        title="Replace file"
        description={canEdit ? undefined : 'Only editors can replace files in this lesson.'}
      >
        <ReplaceFileForm
          courseSlug={course.slug}
          lessonSlug={lesson.slug}
          interrupted={param(query.state) === 'interrupted'}
          current={current}
          pending={pending}
          lessonTitle={lesson.title}
          otherLessons={others.map((other) => other.title)}
          lessonHref={lessonHref}
          canEdit={canEdit}
        />
      </RouteDialog>
    </>
  )
}
