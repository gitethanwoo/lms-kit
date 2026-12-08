import Link from 'next/link'
import { notFound } from 'next/navigation'

import { DocumentThumb } from '@/components/lms/document-thumb'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { courseCrumbs, coursePath, loadLesson } from '@/components/teach/authoring/load'
import { RestoreVersionButton } from '@/components/teach/authoring/restore-version-button'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime, plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { findFile, findPerson, lessonHistory } from '@/lms/queries'
import { cn } from '@/lib/utils'

type Params = { course: string; lesson: string }

/** 33 · Lesson history: pick an earlier version and restore it as a draft. */
export default async function LessonHistoryPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { course, lesson, canEdit } = await loadLesson(courseSlug, lessonSlug)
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
  const file = selected?.fileId ? await findFile(selected.fileId) : undefined
  const text = selected?.blocks.flatMap((block) => (block.type === 'text' ? [block] : [])) ?? []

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
        <PageHeader title="Lesson history" description={lesson.title} />
        {!selected ? (
          <p className="text-muted-foreground">No saved versions yet.</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <nav aria-label="Versions">
              <ol className="flex flex-col gap-1">
                {revisions.map((revision) => {
                  const active = revision.id === selected.id
                  return (
                    <li key={revision.id}>
                      <Link
                        href={`${historyHref}?revision=${revision.id}`}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex flex-col gap-1 rounded-lg px-4 py-3 transition-colors hover:bg-muted',
                          active && 'bg-muted',
                        )}
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{revision.label}</span>
                          {revision.id === currentDraftId && <StateBadge>Current draft</StateBadge>}
                          {revision.kind === 'published' && (
                            <StateBadge tone="progress">Learners see this</StateBadge>
                          )}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {(revision.authorId && authors.get(revision.authorId)) ??
                            'Unknown author'}
                          {' · '}
                          {formatDateTime(revision.at)}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </nav>

            <Section
              title={selected.label}
              description={formatDateTime(selected.at)}
              className="lg:border-l lg:pl-8"
            >
              {file && (
                <div className="flex items-start gap-4 rounded-lg border p-4">
                  <DocumentThumb file={file} className="w-32 shrink-0" />
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="font-medium">{file.name}</span>
                    {file.pages && (
                      <span className="text-sm text-muted-foreground">
                        {plural(file.pages, 'page')}
                      </span>
                    )}
                  </div>
                </div>
              )}
              {text.length > 0 && (
                <div className="flex flex-col gap-3 rounded-lg border p-4">
                  {text.map((block) => (
                    <p key={block.id}>{block.text}</p>
                  ))}
                </div>
              )}
              {!file && text.length === 0 && (
                <p className="text-sm text-muted-foreground">This version has no text or files.</p>
              )}
              {selected.id === currentDraftId ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    This is the draft you’re working on.
                  </p>
                  <Link
                    href={lessonHref}
                    className={buttonVariants({ size: 'lg', className: 'w-fit' })}
                  >
                    Continue editing
                  </Link>
                </>
              ) : canEdit ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Restoring creates a new draft. Learners keep seeing the published lesson.
                  </p>
                  <RestoreVersionButton
                    courseSlug={course.slug}
                    lessonSlug={lesson.slug}
                    versionId={selected.id}
                  />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Editors and instructors can restore earlier versions.
                </p>
              )}
            </Section>
          </div>
        )}
      </Page>
    </>
  )
}
