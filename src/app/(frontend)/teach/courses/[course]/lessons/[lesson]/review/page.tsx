import Link from 'next/link'

import { DocumentThumb } from '@/components/lms/document-thumb'
import { Notice } from '@/components/lms/notice'
import { Page, PageActions, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import {
  courseCrumbs,
  coursePath,
  instructorName,
  loadLesson,
} from '@/components/teach/authoring/load'
import { PublishLessonButton } from '@/components/teach/authoring/publish-lesson-button'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { plural } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import { findFile, findPerson, getEditConflict } from '@/lms/queries'
import type { FileAsset, LessonBlock } from '@/lms/types'

type Params = { course: string; lesson: string }

type Change =
  | { type: 'file'; before: FileAsset; after: FileAsset }
  | { type: 'text'; before: string; after: string }
  | { type: 'added' | 'removed'; label: string }
  | { type: 'moved' }

const missingFile = (id: string): FileAsset => ({ id, name: 'A file that was removed', url: '' })

async function fileOf(id: string) {
  return (await findFile(id)) ?? missingFile(id)
}

/** Pair blocks by id and report what differs between published and draft. */
async function diffBlocks(before: LessonBlock[], after: LessonBlock[]): Promise<Change[]> {
  const changes: Change[] = []
  const label = async (block: LessonBlock) =>
    block.type === 'file'
      ? (await fileOf(block.fileId)).name
      : block.type === 'video'
        ? 'Video'
        : `Text: “${block.text.slice(0, 80)}${block.text.length > 80 ? '…' : ''}”`

  for (const next of after) {
    const previous = before.find((block) => block.id === next.id)
    if (!previous) changes.push({ type: 'added', label: await label(next) })
    else if (previous.type === 'file' && next.type === 'file' && previous.fileId !== next.fileId)
      changes.push({
        type: 'file',
        before: await fileOf(previous.fileId),
        after: await fileOf(next.fileId),
      })
    else if (previous.type === 'text' && next.type === 'text' && previous.text !== next.text)
      changes.push({ type: 'text', before: previous.text, after: next.text })
  }
  for (const previous of before) {
    if (!after.some((block) => block.id === previous.id)) {
      changes.push({ type: 'removed', label: await label(previous) })
    }
  }
  const order = (blocks: LessonBlock[], others: LessonBlock[]) =>
    blocks.filter((block) => others.some((other) => other.id === block.id)).map((block) => block.id)
  if (changes.length === 0 && order(before, after).join() !== order(after, before).join()) {
    changes.push({ type: 'moved' })
  }
  return changes
}

function FilePreview({ heading, file }: { heading: string; file: FileAsset }) {
  return (
    <Section title={heading} headingLevel="h3">
      <div className="flex flex-col items-center gap-4 rounded-lg border bg-muted/40 p-6">
        <DocumentThumb file={file} className="w-40" />
        <div className="flex flex-col items-center gap-0.5 text-center">
          <span className="font-medium">{file.name}</span>
          {file.pages && (
            <span className="text-sm text-muted-foreground">{plural(file.pages, 'page')}</span>
          )}
        </div>
      </div>
    </Section>
  )
}

/** 09 · Review and publish lesson changes. */
export default async function ReviewLessonPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { viewer, course, lesson, canEdit, canPublish } = await loadLesson(courseSlug, lessonSlug)
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`
  const firstPublish = !lesson.published
  const changes = lesson.draft
    ? await diffBlocks(lesson.published?.blocks ?? [], lesson.draft.blocks)
    : []
  const hasChanges = Boolean(lesson.draft)
  const [instructor, conflict] = await Promise.all([
    instructorName(course),
    getEditConflict(course.slug, lesson.slug, viewer.person.id),
  ])
  const otherAuthor = conflict ? await findPerson(conflict.otherAuthorId) : undefined

  return (
    <>
      <Topbar
        crumbs={courseCrumbs(
          course,
          { label: lesson.title, href: lessonHref },
          { label: 'Review changes' },
        )}
      />
      <Page>
        <PageHeader
          title={firstPublish ? 'Review and publish' : 'Review lesson changes'}
          description={lesson.title}
        />

        {conflict && (
          <Notice
            tone="warning"
            title={`${otherAuthor?.name ?? 'Someone'} changed the opening paragraph after you.`}
            action={
              <Link
                href={`${lessonHref}/resolve`}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Resolve edits
              </Link>
            }
          >
            Publishing now publishes their wording.
          </Notice>
        )}

        {!hasChanges ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No unpublished changes</EmptyTitle>
              <EmptyDescription>
                Learners already see the latest version of {lesson.title}.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : firstPublish ? (
          <p className="text-muted-foreground">
            {lesson.title} hasn’t been published. Publishing makes it available to enrolled
            learners as soon as it’s in the published course outline.
          </p>
        ) : changes.length === 0 ? (
          <p className="text-muted-foreground">
            The content is the same as the published lesson. The draft changes other settings,
            such as access rules.
          </p>
        ) : (
          <div className="flex flex-col gap-8">
            {changes.map((change, index) => (
              <div key={index}>
                {change.type === 'file' && (
                  <div className="grid gap-6 md:grid-cols-2">
                    <FilePreview heading="Currently published" file={change.before} />
                    <FilePreview heading="Lesson draft" file={change.after} />
                  </div>
                )}
                {change.type === 'text' && (
                  <div className="grid gap-6 md:grid-cols-2">
                    <Section title="Currently published" headingLevel="h3">
                      <p className="rounded-lg border bg-muted/40 p-4">{change.before}</p>
                    </Section>
                    <Section title="Lesson draft" headingLevel="h3">
                      <p className="rounded-lg border p-4">{change.after}</p>
                    </Section>
                  </div>
                )}
                {(change.type === 'added' || change.type === 'removed') && (
                  <p className="text-sm">
                    <span className="font-medium">
                      {change.type === 'added' ? 'Added' : 'Removed'}:
                    </span>{' '}
                    {change.label}
                  </p>
                )}
                {change.type === 'moved' && (
                  <p className="text-sm">
                    <span className="font-medium">Reordered:</span> the same blocks in a new order
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {course.pendingOutlineMoves > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted px-4 py-3 text-sm">
            <span className="font-medium">Also in draft</span>
            <span>Course outline · {plural(course.pendingOutlineMoves, 'move')}</span>
            <span className="text-muted-foreground sm:ml-auto">Publish separately</span>
          </div>
        )}

        <PageActions
          start={
            <Link href={lessonHref} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              {canEdit ? 'Back to editing' : 'Back to lesson'}
            </Link>
          }
        >
          {hasChanges &&
            (canPublish ? (
              <PublishLessonButton courseSlug={course.slug} lessonSlug={lesson.slug} />
            ) : canEdit ? (
              <p className="text-sm text-muted-foreground">
                Only {instructor} can publish. Your draft is saved for them to review.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">Only {instructor} can publish.</p>
            ))}
        </PageActions>
      </Page>
    </>
  )
}
