import Link from 'next/link'

import LessonEditorPage from '@/app/(frontend)/teach/courses/[course]/lessons/[lesson]/page'
import { RouteDialog } from '@/components/lms/route-dialog'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { ConflictResolver } from '@/components/teach/authoring/conflict-resolver'
import { coursePath, instructorName, loadLesson } from '@/components/teach/authoring/load'
import { buttonVariants } from '@/components/ui/button'
import type { ScreenProps } from '@/lms/page-props'
import { findPerson, getEditConflict } from '@/lms/queries'

type Params = { course: string; lesson: string }

/** 31 · Resolve a conflict between two people's edits to one lesson, over the editor. */
export default async function ResolveConflictPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { viewer, course, lesson, role, canEdit } = await loadLesson(courseSlug, lessonSlug)
  const conflict = await getEditConflict(course.slug, lesson.slug, viewer.person.id)
  const other = conflict ? await findPerson(conflict.otherAuthorId) : undefined
  const otherName = other?.name ?? 'Someone else'
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`

  return (
    <>
      <LessonEditorPage params={params} searchParams={Promise.resolve({})} />
      <RouteDialog
        closeHref={lessonHref}
        title={conflict ? 'Which wording should the draft keep?' : 'No overlapping edits'}
        description={
          conflict
            ? `You and ${otherName} both changed this paragraph in ${lesson.title}. Highlighted words are where the versions differ.`
            : `No one has changed your wording in ${lesson.title} since you last saved it.`
        }
        className="max-w-2xl"
      >
        {!conflict ? (
          <div className="flex justify-end">
            <Link
              href={lessonHref}
              scroll={false}
              className={buttonVariants({ variant: 'outline' })}
            >
              Close
            </Link>
          </div>
        ) : canEdit ? (
          <ConflictResolver
            courseSlug={course.slug}
            lessonSlug={lesson.slug}
            theirVersionId={conflict.theirVersionId}
            yours={conflict.yours}
            theirs={conflict.theirs}
            otherFirstName={other?.firstName ?? 'Their'}
            suggested={conflict.suggested}
            lessonHref={lessonHref}
          />
        ) : (
          <AccessNotice
            role={role}
            canEdit={canEdit}
            canPublish
            instructor={await instructorName(course)}
          />
        )}
      </RouteDialog>
    </>
  )
}
