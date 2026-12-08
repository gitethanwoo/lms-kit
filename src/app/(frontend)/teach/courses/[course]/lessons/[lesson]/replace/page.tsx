import { notFound } from 'next/navigation'

import { courseCrumbs, coursePath, loadLesson } from '@/components/teach/authoring/load'
import { ReplaceFileForm, type ReplaceState } from '@/components/teach/authoring/replace-file-form'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { param, type ScreenProps } from '@/lms/page-props'
import { getFile, lessonsUsingFile } from '@/lms/queries'
import type { LessonBlock } from '@/lms/types'

type Params = { course: string; lesson: string }

/** The demo's only replacement pairs: a worksheet and its next version. */
const nextVersion: Record<string, string> = { 'light-journal': 'light-journal-v2' }

/** 06 · Replace media. `?state=interrupted` shows the failed upload. */
export default async function ReplaceFilePage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const query = await searchParams
  const { course, lesson } = loadLesson(courseSlug, lessonSlug)

  const blocks: LessonBlock[] = [...(lesson.published?.blocks ?? []), ...(lesson.draft?.blocks ?? [])]
  const fileIds = blocks.flatMap((block) => (block.type === 'file' ? [block.fileId] : []))
  const fileId = param(query.file) ?? fileIds[0]
  if (!fileId || !fileIds.includes(fileId)) notFound()

  const current = getFile(fileId)
  const replacement = getFile(nextVersion[fileId] ?? fileId)
  const raw = param(query.state)
  const state: ReplaceState = raw === 'interrupted' || raw === 'uploaded' ? raw : 'choose'

  const usages = [lesson, ...lessonsUsingFile(fileId).filter((other) => other.slug !== lesson.slug)].map(
    (usage) => usage.title,
  )
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`

  return (
    <>
      <Topbar
        crumbs={courseCrumbs(course, { label: lesson.title, href: lessonHref }, { label: 'Replace worksheet' })}
      />
      <Page>
        <PageHeader title="Replace worksheet" description={lesson.title} />
        <ReplaceFileForm
          state={state}
          current={current}
          replacement={replacement}
          lessonTitle={lesson.title}
          usages={usages}
          lessonHref={lessonHref}
          retryHref={`${lessonHref}/replace?file=${fileId}&state=uploaded`}
        />
      </Page>
    </>
  )
}
