import { HistoryIcon } from 'lucide-react'
import Link from 'next/link'

import { Notice } from '@/components/lms/notice'
import { PublishStateBadge, SaveState } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { LessonComposer } from '@/components/teach/authoring/lesson-composer'
import {
  courseCrumbs,
  coursePath,
  instructorName,
  loadLesson,
} from '@/components/teach/authoring/load'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { findFile, findPerson, getEditConflict } from '@/lms/queries'
import type { FileAsset } from '@/lms/types'

type Params = { course: string; lesson: string }

const done: Record<string, string> = {
  published: 'Published. Learners now see this version.',
  replaced: 'Worksheet replaced in the draft. Learners keep the current file until you publish.',
  restored: 'Earlier version restored as a draft. Learners keep the published lesson.',
  resolved: 'Edits resolved and saved as a draft.',
}

/** 05 · Compose a lesson. Shows the draft when there is one. `?done=` confirms the last step. */
export default async function LessonEditorPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { viewer, course, lesson, item, role, canEdit, canPublish } = await loadLesson(
    courseSlug,
    lessonSlug,
  )
  const content = lesson.draft ?? lesson.published
  const blocks = content?.blocks ?? []
  const base = `${coursePath(course)}/lessons/${lesson.slug}`
  const confirmation = done[param((await searchParams).done) ?? '']

  const files: Record<string, FileAsset> = {}
  for (const block of blocks) {
    if (block.type !== 'file') continue
    const file = await findFile(block.fileId)
    if (file) files[block.fileId] = file
  }
  const [conflict, instructor] = await Promise.all([
    getEditConflict(course.slug, lesson.slug, viewer.person.id),
    instructorName(course),
  ])
  const otherAuthor = conflict ? await findPerson(conflict.otherAuthorId) : undefined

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
                {lesson.archived
                  ? 'Archived lesson with a draft'
                  : lesson.published
                    ? 'Published lesson with unpublished changes'
                    : 'Not published yet'}
                {' · '}saved {formatDateTime(lesson.draft.savedAt)}
              </span>
            )
          }
          actions={
            <>
              <Link
                href={`${base}/history`}
                className={buttonVariants({ variant: 'ghost', size: 'lg' })}
              >
                <HistoryIcon data-icon="inline-start" />
                History
              </Link>
              <Link
                href={`/learning/${course.slug}/lessons/${lesson.slug}`}
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                Preview lesson
              </Link>
              {lesson.draft && canEdit && (
                <Link href={`${base}/review`} className={buttonVariants({ size: 'lg' })}>
                  {lesson.published ? 'Review changes' : 'Review and publish'}
                </Link>
              )}
            </>
          }
        />
        {confirmation && <Notice tone="success" live title={confirmation} />}
        {conflict && canEdit && (
          <Notice
            tone="warning"
            title={`${otherAuthor?.name ?? 'Someone'} changed the opening paragraph after you.`}
            action={
              <Link
                href={`${base}/resolve`}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Resolve edits
              </Link>
            }
          >
            Choose which wording to keep before publishing.
          </Notice>
        )}
        {lesson.archived && (
          <Notice title="This lesson is archived.">
            It’s out of the course outline. Learners who follow an old link are told why.
          </Notice>
        )}
        <AccessNotice
          role={role}
          canEdit={canEdit}
          canPublish={canPublish}
          instructor={instructor}
        />
        <LessonComposer
          courseSlug={course.slug}
          lessonSlug={lesson.slug}
          version={lesson.draft?.savedAt ?? lesson.published?.publishedAt ?? ''}
          blocks={blocks}
          files={files}
          lessonHref={base}
          canEdit={canEdit}
        />
      </Page>
    </>
  )
}
