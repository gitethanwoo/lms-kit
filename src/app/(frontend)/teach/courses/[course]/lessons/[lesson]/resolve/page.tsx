import { ConflictResolver } from '@/components/teach/authoring/conflict-resolver'
import { courseCrumbs, coursePath, loadLesson } from '@/components/teach/authoring/load'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import type { ScreenProps } from '@/lms/page-props'
import { getEditConflict, getPerson } from '@/lms/queries'
import { notFound } from 'next/navigation'

type Params = { course: string; lesson: string }

/** 31 · Resolve a conflict between two people's edits to one lesson. */
export default async function ResolveConflictPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { course, lesson } = loadLesson(courseSlug, lessonSlug)
  const conflict = getEditConflict()
  if (conflict.lessonSlug !== lesson.slug) notFound()
  const other = getPerson(conflict.otherAuthorId)
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: lesson.title, href: lessonHref }, { label: 'Resolve edits' })} />
      <Page width="narrow">
        <PageHeader
          title="Resolve overlapping edits"
          description={`You and ${other.name} edited the same paragraph in ${lesson.title}.`}
        />
        <ConflictResolver
          yours={conflict.yours}
          theirs={conflict.theirs}
          otherFirstName={other.firstName}
          suggested={conflict.suggested}
          lessonHref={lessonHref}
        />
      </Page>
    </>
  )
}
