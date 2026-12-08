import { HistoryIcon } from 'lucide-react'
import Link from 'next/link'

import { PublishStateBadge, SaveState } from '@/components/lms/status-badge'
import { LessonComposer } from '@/components/teach/authoring/lesson-composer'
import { courseCrumbs, coursePath, loadLesson } from '@/components/teach/authoring/load'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import { getFile } from '@/lms/queries'
import type { FileAsset } from '@/lms/types'

type Params = { course: string; lesson: string }

/** 05 · Compose a lesson. Shows the draft when there is one. */
export default async function LessonEditorPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { course, lesson, item } = loadLesson(courseSlug, lessonSlug)
  const content = lesson.draft ?? lesson.published
  const blocks = content?.blocks ?? []
  const base = `${coursePath(course)}/lessons/${lesson.slug}`

  const files: Record<string, FileAsset> = {}
  for (const block of blocks) {
    if (block.type === 'file') files[block.fileId] = getFile(block.fileId)
  }

  const hasPublishedChanges = Boolean(lesson.draft && lesson.published)

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: lesson.title })} />
      <Page>
        <PageHeader
          title={lesson.title}
          status={
            lesson.draft ? (
              <SaveState>Draft saved</SaveState>
            ) : (
              <PublishStateBadge state={item.state} />
            )
          }
          description={
            lesson.draft && (
              <span className="text-sm">
                {item.state === 'published' ? 'Published lesson with unpublished changes' : 'Not published yet'}
                {' · '}saved {formatDateTime(lesson.draft.savedAt)}
              </span>
            )
          }
          actions={
            <>
              <Link href={`${base}/history`} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
                <HistoryIcon data-icon="inline-start" />
                History
              </Link>
              <Link
                href={`/learning/${course.slug}/lessons/${lesson.slug}`}
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                Preview lesson
              </Link>
              {hasPublishedChanges && (
                <Link href={`${base}/review`} className={buttonVariants({ size: 'lg' })}>
                  Review changes
                </Link>
              )}
            </>
          }
        />
        <LessonComposer
          blocks={blocks}
          files={files}
          lessonHref={base}
        />
      </Page>
    </>
  )
}
