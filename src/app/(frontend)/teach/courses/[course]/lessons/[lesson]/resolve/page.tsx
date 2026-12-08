import Link from 'next/link'

import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { ConflictResolver } from '@/components/teach/authoring/conflict-resolver'
import {
  courseCrumbs,
  coursePath,
  instructorName,
  loadLesson,
} from '@/components/teach/authoring/load'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import type { ScreenProps } from '@/lms/page-props'
import { findPerson, getEditConflict } from '@/lms/queries'

type Params = { course: string; lesson: string }

/** 31 · Resolve a conflict between two people's edits to one lesson. */
export default async function ResolveConflictPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { viewer, course, lesson, role, canEdit } = await loadLesson(courseSlug, lessonSlug)
  const conflict = await getEditConflict(course.slug, lesson.slug, viewer.person.id)
  const other = conflict ? await findPerson(conflict.otherAuthorId) : undefined
  const otherName = other?.name ?? 'Someone else'
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`

  return (
    <>
      <Topbar
        crumbs={courseCrumbs(
          course,
          { label: lesson.title, href: lessonHref },
          { label: 'Resolve edits' },
        )}
      />
      <Page width="narrow">
        <PageHeader
          title="Resolve overlapping edits"
          description={
            conflict
              ? `You and ${otherName} edited the same paragraph in ${lesson.title}.`
              : lesson.title
          }
        />
        {!conflict ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No overlapping edits</EmptyTitle>
              <EmptyDescription>
                No one has changed your wording in {lesson.title} since you last saved it.
              </EmptyDescription>
            </EmptyHeader>
            <Link href={lessonHref} className={buttonVariants({ variant: 'outline' })}>
              Back to the lesson
            </Link>
          </Empty>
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
      </Page>
    </>
  )
}
