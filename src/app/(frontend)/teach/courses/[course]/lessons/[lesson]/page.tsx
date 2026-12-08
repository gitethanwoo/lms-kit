import Link from 'next/link'

import { Flash } from '@/components/lms/flash'
import { Notice } from '@/components/lms/notice'
import { PublishStateBadge } from '@/components/lms/status-badge'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { LessonComposer } from '@/components/teach/authoring/lesson-composer'
import { LessonTabs } from '@/components/teach/authoring/lesson-tabs'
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
        <LessonComposer
          courseSlug={course.slug}
          lessonSlug={lesson.slug}
          version={lesson.draft?.savedAt ?? lesson.published?.publishedAt ?? ''}
          blocks={blocks}
          files={files}
          lessonHref={base}
          canEdit={canEdit}
          title={lesson.title}
          state={
            <PublishStateBadge
              state={item.state}
              hasDraft={Boolean(lesson.draft && lesson.published)}
            />
          }
          savedAt={lesson.draft ? `Draft saved ${formatDateTime(lesson.draft.savedAt)}` : undefined}
          tabs={<LessonTabs base={base} active="content" />}
          previewHref={`/learning/${course.slug}/lessons/${lesson.slug}`}
          review={
            lesson.draft && canEdit
              ? {
                  href: `${base}/review`,
                  label: lesson.published ? 'Review changes' : 'Review and publish',
                }
              : undefined
          }
          notice={
            <>
              {confirmation && <Flash title={confirmation} clear={['done']} />}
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
            </>
          }
        />
      </Page>
    </>
  )
}
