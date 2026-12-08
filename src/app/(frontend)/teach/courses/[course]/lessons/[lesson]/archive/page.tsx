import OutlinePage from '@/app/(frontend)/teach/courses/[course]/outline/page'
import { RouteAlertDialog } from '@/components/lms/route-dialog'
import { ArchiveButton } from '@/components/teach/authoring/archive-button'
import { coursePath, instructorName, loadLesson } from '@/components/teach/authoring/load'
import type { ScreenProps } from '@/lms/page-props'

type Params = { course: string; lesson: string }

/**
 * 10 · Archive a lesson: a confirmation over the outline, with its effect on
 * learners spelled out first.
 */
export default async function ArchiveLessonPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { course, lesson, item, canPublish } = await loadLesson(courseSlug, lessonSlug)
  const outlineHref = `${coursePath(course)}/outline`
  const archived = item.state === 'archived' || Boolean(lesson.archived)
  const draftNote =
    lesson.draft && lesson.published
      ? ` The unpublished draft stays a draft; ${archived ? 'restoring' : 'archiving'} doesn’t publish it.`
      : ''

  return (
    <>
      <OutlinePage params={params} searchParams={searchParams} />
      <RouteAlertDialog
        closeHref={outlineHref}
        title={archived ? `Restore “${lesson.title}”?` : `Archive “${lesson.title}”?`}
        description={
          archived
            ? `It goes back into the outline where it was, and learners can open it again.${draftNote}`
            : 'Archiving takes the lesson out of the course for learners. That means:'
        }
        cancelLabel={canPublish ? 'Cancel' : 'Close'}
        action={
          canPublish ? (
            <ArchiveButton
              courseSlug={course.slug}
              lessonSlug={lesson.slug}
              archive={!archived}
              variant={archived ? 'default' : 'destructive'}
              size="default"
            >
              {archived ? 'Restore lesson' : 'Archive lesson'}
            </ArchiveButton>
          ) : null
        }
      >
        {!archived && (
          <>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>It leaves the outline, and new learners won’t see it.</li>
              <li>Learners who finished it keep it on their record.</li>
              <li>Graders can still open past submissions.</li>
            </ul>
            <p className="text-muted-foreground">
              The published version and its history are kept, so you can restore it later.
              {draftNote}
            </p>
          </>
        )}
        {!canPublish && (
          <p className="text-muted-foreground">
            Only {await instructorName(course)} can {archived ? 'restore' : 'archive'} lessons.
          </p>
        )}
      </RouteAlertDialog>
    </>
  )
}
