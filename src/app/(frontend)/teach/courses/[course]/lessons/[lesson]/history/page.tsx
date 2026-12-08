import Link from 'next/link'
import { notFound } from 'next/navigation'

import { LessonPreview } from '@/components/lms/lesson-preview'
import { PublishStateBadge, StateBadge } from '@/components/lms/status-badge'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { EditorHeader } from '@/components/teach/authoring/editor-header'
import { LessonTabs } from '@/components/teach/authoring/lesson-tabs'
import { courseCrumbs, coursePath, loadLesson } from '@/components/teach/authoring/load'
import { RestoreVersionButton } from '@/components/teach/authoring/restore-version-button'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime, plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { findFile, findPerson, findVideo, lessonHistory } from '@/lms/queries'
import type { FileAsset } from '@/lms/types'
import { cn } from '@/lib/utils'

type Params = { course: string; lesson: string }

/**
 * 33 · Lesson history: the chosen version as learners would see it, with every
 * saved version in a rail beside it. Restoring copies it into a new draft.
 */
export default async function LessonHistoryPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { course, lesson, item, canEdit } = await loadLesson(courseSlug, lessonSlug)
  const revisions = await lessonHistory(course.slug, lesson.slug)
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`
  const historyHref = `${lessonHref}/history`

  const requested = param((await searchParams).revision)
  const selected = requested
    ? revisions.find((revision) => revision.id === requested)
    : revisions[0]
  if (requested && !selected) notFound()

  // Every unpublished save is a draft version; only the newest one is the working draft.
  const currentDraftId = revisions.find((revision) => revision.kind === 'draft')?.id
  const authorIds = [...new Set(revisions.flatMap((revision) => revision.authorId ?? []))]
  const authors = new Map(
    await Promise.all(authorIds.map(async (id) => [id, (await findPerson(id))?.name] as const)),
  )
  const files: Record<string, FileAsset> = {}
  for (const block of selected?.blocks ?? []) {
    if (block.type !== 'file') continue
    const file = await findFile(block.fileId)
    if (file) files[block.fileId] = file
  }
  // Versions load one level deep, which stops short of a video's poster.
  const blocks = await Promise.all(
    (selected?.blocks ?? []).map(async (block) =>
      block.type === 'video' && !block.poster
        ? { ...block, poster: (await findVideo(block.video.id))?.poster }
        : block,
    ),
  )
  const isCurrentDraft = selected?.id === currentDraftId

  return (
    <>
      <Topbar
        crumbs={courseCrumbs(
          course,
          { label: lesson.title, href: lessonHref },
          { label: 'History' },
        )}
      />
      <Page>
        <EditorHeader
          title={lesson.title}
          state={
            <PublishStateBadge
              state={item.state}
              hasDraft={Boolean(lesson.draft && lesson.published)}
            />
          }
          tabs={<LessonTabs base={lessonHref} active="history" />}
          previewHref={`/learning/${course.slug}/lessons/${lesson.slug}`}
          actions={
            selected &&
            (isCurrentDraft ? (
              <Link href={lessonHref} className={buttonVariants({ size: 'lg' })}>
                Continue editing
              </Link>
            ) : (
              canEdit && (
                <RestoreVersionButton
                  courseSlug={course.slug}
                  lessonSlug={lesson.slug}
                  versionId={selected.id}
                />
              )
            ))
          }
        />
        {!selected ? (
          <p className="text-muted-foreground">No saved versions yet.</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section aria-labelledby="version-title" className="flex min-w-0 flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="version-title" className="font-medium">
                  {selected.label}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {isCurrentDraft
                    ? 'The draft you’re working on'
                    : canEdit
                      ? 'Restoring copies this into a new draft. Learners keep the published lesson.'
                      : 'Editors and instructors can restore earlier versions.'}
                </p>
              </div>
              <div className="rounded-xl border bg-card p-6 sm:p-8">
                <LessonPreview
                  title={lesson.title}
                  intro={selected.intro}
                  blocks={blocks}
                  files={files}
                />
              </div>
            </section>

            <nav aria-label="Versions" className="lg:border-l lg:pl-6">
              <h2 className="mb-3 text-sm font-medium text-muted-foreground">
                {plural(revisions.length, 'version')}
              </h2>
              <ol className="flex flex-col gap-1">
                {revisions.map((revision) => {
                  const active = revision.id === selected.id
                  return (
                    <li key={revision.id}>
                      <Link
                        href={`${historyHref}?revision=${revision.id}`}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex flex-col gap-1 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted',
                          active && 'bg-muted',
                        )}
                      >
                        <span className="text-sm font-medium">{revision.label}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(revision.at)}
                          {' · '}
                          {(revision.authorId && authors.get(revision.authorId)) ??
                            'Unknown author'}
                        </span>
                        {(revision.id === currentDraftId || revision.kind === 'published') && (
                          <span className="flex gap-2 pt-0.5">
                            {revision.id === currentDraftId && (
                              <StateBadge>Current draft</StateBadge>
                            )}
                            {revision.kind === 'published' && (
                              <StateBadge tone="progress">Learners see this</StateBadge>
                            )}
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </nav>
          </div>
        )}
      </Page>
    </>
  )
}
