import Link from 'next/link'

import LessonEditorPage from '@/app/(frontend)/teach/courses/[course]/lessons/[lesson]/page'
import { DiffText } from '@/components/lms/diff-text'
import { DocumentThumb } from '@/components/lms/document-thumb'
import { Notice } from '@/components/lms/notice'
import { RouteDialog } from '@/components/lms/route-dialog'
import { coursePath, instructorName, loadLesson } from '@/components/teach/authoring/load'
import { PublishLessonForm } from '@/components/teach/authoring/publish-lesson-form'
import { buttonVariants } from '@/components/ui/button'
import { formatDate, plural } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import { findFile, findPerson, getEditConflict } from '@/lms/queries'
import type { FileAsset, LessonBlock } from '@/lms/types'
import { diffWords, sideOf } from '@/lms/word-diff'

type Params = { course: string; lesson: string }

type Change =
  | { type: 'file'; before: FileAsset; after: FileAsset }
  | { type: 'text'; before: string; after: string }
  | { type: 'video'; before: string; after: string }
  | { type: 'added' | 'removed'; label: string }
  | { type: 'moved' }

const missingFile = (id: string): FileAsset => ({ id, name: 'A file that was removed', url: '' })

async function fileOf(id: string) {
  return (await findFile(id)) ?? missingFile(id)
}

/** The same block in both versions: by id, else the next unpaired block of its kind. */
function pairBlocks(before: LessonBlock[], after: LessonBlock[]) {
  const paired = new Map<LessonBlock, LessonBlock>()
  const used = new Set<LessonBlock>()
  for (const next of after) {
    const match = before.find((block) => block.id === next.id)
    if (match) {
      paired.set(next, match)
      used.add(match)
    }
  }
  for (const next of after) {
    if (paired.has(next)) continue
    const match = before.find((block) => !used.has(block) && block.type === next.type)
    if (match) {
      paired.set(next, match)
      used.add(match)
    }
  }
  return { paired, removed: before.filter((block) => !used.has(block)) }
}

/** What differs between the published blocks and the draft's. */
async function diffBlocks(before: LessonBlock[], after: LessonBlock[]): Promise<Change[]> {
  const changes: Change[] = []
  const label = async (block: LessonBlock) =>
    block.type === 'file'
      ? (await fileOf(block.fileId)).name
      : block.type === 'video'
        ? block.video.title
        : `“${block.text.slice(0, 80)}${block.text.length > 80 ? '…' : ''}”`

  const { paired, removed } = pairBlocks(before, after)
  for (const next of after) {
    const previous = paired.get(next)
    if (!previous) changes.push({ type: 'added', label: await label(next) })
    else if (previous.type === 'file' && next.type === 'file' && previous.fileId !== next.fileId)
      changes.push({
        type: 'file',
        before: await fileOf(previous.fileId),
        after: await fileOf(next.fileId),
      })
    else if (previous.type === 'text' && next.type === 'text' && previous.text !== next.text)
      changes.push({ type: 'text', before: previous.text, after: next.text })
    else if (
      previous.type === 'video' &&
      next.type === 'video' &&
      previous.video.id !== next.video.id
    )
      changes.push({ type: 'video', before: previous.video.title, after: next.video.title })
  }
  for (const previous of removed) {
    changes.push({ type: 'removed', label: await label(previous) })
  }
  const order = (blocks: LessonBlock[]) =>
    blocks.map((block) => (paired.get(block) ?? block).id).join()
  const beforeOrder = before.filter((block) => [...paired.values()].includes(block))
  if (
    changes.length === 0 &&
    order(after.filter((block) => paired.has(block))) !==
      beforeOrder.map((block) => block.id).join()
  ) {
    changes.push({ type: 'moved' })
  }
  return changes
}

const changeLabels: Record<Change['type'], string> = {
  text: 'Text changed',
  file: 'File replaced',
  video: 'Video replaced',
  added: 'Added',
  removed: 'Removed',
  moved: 'Reordered',
}

function Side({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 p-4">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

function FileSide({ file }: { file: FileAsset }) {
  return (
    <span className="flex items-center gap-3">
      <DocumentThumb file={file} className="w-8 shrink-0" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{file.name}</span>
        {file.pages && (
          <span className="text-xs text-muted-foreground">{plural(file.pages, 'page')}</span>
        )}
      </span>
    </span>
  )
}

/** One change as a card: what it is, then published beside draft. */
function ChangeCard({ change }: { change: Change }) {
  const sides =
    change.type === 'text'
      ? (() => {
          const parts = diffWords(change.before, change.after)
          return [
            <DiffText key="before" parts={sideOf(parts, 'before')} />,
            <DiffText key="after" parts={sideOf(parts, 'after')} />,
          ]
        })()
      : change.type === 'file'
        ? [
            <FileSide key="before" file={change.before} />,
            <FileSide key="after" file={change.after} />,
          ]
        : change.type === 'video'
          ? [<span key="before">{change.before}</span>, <span key="after">{change.after}</span>]
          : undefined
  return (
    <li className="overflow-hidden rounded-lg border">
      <div className="flex items-baseline gap-2 border-b bg-muted/50 px-4 py-2 text-sm">
        <span className="font-medium">{changeLabels[change.type]}</span>
        {(change.type === 'added' || change.type === 'removed') && (
          <span className="truncate text-muted-foreground">{change.label}</span>
        )}
        {change.type === 'moved' && (
          <span className="text-muted-foreground">The same blocks in a new order</span>
        )}
      </div>
      {sides && (
        <div className="grid divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <Side label="Published">{sides[0]}</Side>
          <Side label="Draft">{sides[1]}</Side>
        </div>
      )}
    </li>
  )
}

/** 09 · Review and publish lesson changes, as a dialog over the lesson editor. */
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

  const description = !hasChanges
    ? `Learners already see the latest version of ${lesson.title}.`
    : firstPublish
      ? 'Enrolled learners can open it as soon as it’s in the published course outline.'
      : changes.length === 0
        ? 'The content matches what’s published. The draft changes other settings, such as access.'
        : `${plural(changes.length, 'change')} since it was published ${formatDate(lesson.published!.publishedAt)}.`

  return (
    <>
      <LessonEditorPage params={params} searchParams={Promise.resolve({})} />
      <RouteDialog
        closeHref={lessonHref}
        title={
          !hasChanges
            ? 'Nothing to publish'
            : firstPublish
              ? `Publish “${lesson.title}”?`
              : 'Review changes'
        }
        description={description}
        className="max-w-3xl"
      >
        {conflict && (
          <Notice
            tone="warning"
            title={`${otherAuthor?.name ?? 'Someone'} changed the opening paragraph after you.`}
            action={
              <Link
                href={`${lessonHref}/resolve`}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Compare edits
              </Link>
            }
          >
            Publishing now publishes their wording.
          </Notice>
        )}

        {changes.length > 0 && !firstPublish && (
          <ul className="flex flex-col gap-3">
            {changes.map((change, index) => (
              <ChangeCard key={index} change={change} />
            ))}
          </ul>
        )}

        {course.pendingOutlineMoves > 0 && (
          <p className="text-sm text-muted-foreground">
            The course outline also has {plural(course.pendingOutlineMoves, 'unpublished move')}.
            Publish those from the outline.
          </p>
        )}

        {hasChanges ? (
          <PublishLessonForm
            courseSlug={course.slug}
            lessonSlug={lesson.slug}
            cancelHref={lessonHref}
            canPublish={canPublish}
            notice={
              canPublish
                ? undefined
                : canEdit
                  ? `Only ${instructor} can publish. Your draft is saved for them to review.`
                  : `Only ${instructor} can publish.`
            }
          />
        ) : (
          <div className="flex justify-end">
            <Link
              href={lessonHref}
              scroll={false}
              className={buttonVariants({ variant: 'outline' })}
            >
              Close
            </Link>
          </div>
        )}
      </RouteDialog>
    </>
  )
}
