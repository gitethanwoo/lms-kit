'use client'

import {
  CirclePlayIcon,
  FileTextIcon,
  GripVerticalIcon,
  PlusIcon,
  TextIcon,
  Trash2Icon,
  UploadIcon,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { FileRow } from '@/components/lms/file-row'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { plural } from '@/lms/format'
import type { FileAsset, LessonBlock, VideoAsset } from '@/lms/types'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { saveLessonAction } from './actions'
import { EditorHeader } from './editor-header'
import { ComposerVideo, VideoUpload } from './video-block'

type NewKind = 'video' | 'file'

type ComposerBlock = LessonBlock | { type: 'empty'; id: string; kind: NewKind; file?: File }

const insertChoices: { kind: 'text' | NewKind; label: string; icon: LucideIcon }[] = [
  { kind: 'text', label: 'Text', icon: TextIcon },
  { kind: 'video', label: 'Video', icon: CirclePlayIcon },
  { kind: 'file', label: 'File', icon: FileTextIcon },
]

const isNew = (id: string) => id.startsWith('new-')

/** The blocks as the save action takes them, plus the files to upload with them. */
function toInput(blocks: ComposerBlock[]) {
  const uploads: [string, File][] = []
  const input = blocks.flatMap((block): Record<string, string | undefined>[] => {
    switch (block.type) {
      case 'text':
        return [{ type: 'text', id: isNew(block.id) ? undefined : block.id, text: block.text }]
      case 'video':
        // A video uploaded in this session becomes a new block; others keep theirs.
        return [
          isNew(block.id)
            ? { type: 'video', video: block.video.id }
            : { type: 'video', id: block.id },
        ]
      case 'file':
        return [{ type: block.type, id: block.id }]
      case 'empty':
        if (block.kind !== 'file' || !block.file) return []
        uploads.push([block.id, block.file])
        return [{ type: 'file', upload: block.id }]
    }
  })
  return { json: JSON.stringify(input), uploads }
}

/**
 * 05 · Compose a lesson: a single column of blocks. A "+" between any two
 * blocks, or at the end, opens a menu of block types. Saving writes a draft;
 * learners see the published lesson until it is published from the review
 * screen.
 */
export function LessonComposer({
  courseSlug,
  lessonSlug,
  version,
  blocks: initial,
  files,
  lessonHref,
  canEdit,
  title,
  state: lessonState,
  savedAt,
  tabs,
  previewHref,
  review,
  notice,
}: {
  courseSlug: string
  lessonSlug: string
  /** Changes whenever the lesson is saved; the composer then starts over from the saved blocks. */
  version: string
  blocks: LessonBlock[]
  files: Record<string, FileAsset>
  /** The lesson's editor path; file blocks link to its replace flow. */
  lessonHref: string
  canEdit: boolean
  title: string
  state: React.ReactNode
  /** When the draft was last saved, in words; shown while nothing is unsaved. */
  savedAt?: string
  tabs?: React.ReactNode
  previewHref: string
  /** The review screen, once there is a draft to publish. */
  review?: { href: string; label: string }
  notice?: React.ReactNode
}) {
  const [blocks, setBlocks] = React.useState<ComposerBlock[]>(initial)
  const [shown, setShown] = React.useState(version)
  if (shown !== version) {
    setShown(version)
    setBlocks(initial)
  }
  const nextId = React.useRef(1)
  const [state, action, pending] = React.useActionState(saveLessonAction, idle)

  const { json, uploads } = toInput(blocks)
  const dirty = json !== toInput(initial).json
  const unsaved = blocks.filter((block) => block.type === 'empty' && !block.file).length

  function insert(index: number, kind: 'text' | NewKind) {
    const id = `new-${nextId.current++}`
    const block: ComposerBlock =
      kind === 'text' ? { type: 'text', id, text: '' } : { type: 'empty', id, kind }
    setBlocks((current) => [...current.slice(0, index), block, ...current.slice(index)])
  }

  function remove(id: string) {
    setBlocks((current) => current.filter((block) => block.id !== id))
  }

  function move(index: number, delta: number) {
    setBlocks((current) => {
      const target = index + delta
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      const [block] = next.splice(index, 1)
      next.splice(target, 0, block)
      return next
    })
  }

  function updateText(id: string, text: string) {
    setBlocks((current) =>
      current.map((block) =>
        block.id === id && block.type === 'text' ? { ...block, text } : block,
      ),
    )
  }

  /** An uploaded video fills its empty block; later status updates replace the video. */
  function setVideo(id: string, video: VideoAsset) {
    setBlocks((current) =>
      current.map((block) =>
        block.id === id &&
        (block.type === 'video' || (block.type === 'empty' && block.kind === 'video'))
          ? {
              type: 'video',
              id,
              video,
              poster: video.poster,
              durationSeconds: video.durationSeconds,
            }
          : block,
      ),
    )
  }

  function attach(id: string, file: File | undefined) {
    setBlocks((current) =>
      current.map((block) =>
        block.id === id && block.type === 'empty' ? { ...block, file } : block,
      ),
    )
  }

  return (
    <form
      action={(form) => {
        for (const [key, file] of uploads) form.set(`upload:${key}`, file)
        return action(form)
      }}
      className="flex flex-col gap-8"
    >
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="lesson" value={lessonSlug} />
      <Input type="hidden" name="blocks" value={json} />
      <Input type="hidden" name="changeNote" value="" />
      <EditorHeader
        title={title}
        state={lessonState}
        meta={dirty ? 'Unsaved changes' : savedAt}
        tabs={tabs}
        previewHref={previewHref}
        actions={
          canEdit && (
            <>
              <Button type="submit" variant="outline" size="lg" disabled={pending || !dirty}>
                {pending ? 'Saving…' : 'Save draft'}
              </Button>
              {review &&
                (dirty ? (
                  <Button size="lg" disabled title="Save the draft first">
                    {review.label}
                  </Button>
                ) : (
                  <Link href={review.href} className={buttonVariants({ size: 'lg' })}>
                    {review.label}
                  </Link>
                ))}
            </>
          )
        }
      />
      {notice}
      {canEdit && (state.error || unsaved > 0) && (
        <div aria-live="polite" className="flex flex-col gap-2">
          <ActionMessage state={state} pending={pending} />
          {unsaved > 0 && (
            <p className="text-sm text-muted-foreground">
              {plural(unsaved, 'empty block')} won’t be saved.
            </p>
          )}
        </div>
      )}
      <div className="flex max-w-3xl flex-col" aria-label="Lesson content" role="group">
        {blocks.length === 0 && !canEdit && (
          <p className="text-muted-foreground">This lesson has no content yet.</p>
        )}
        {blocks.map((block, index) => (
          <React.Fragment key={block.id}>
            {canEdit && <InsertPoint onInsert={(kind) => insert(index, kind)} />}
            <BlockFrame
              label={blockLabel(block, files)}
              canEdit={canEdit}
              first={index === 0}
              last={index === blocks.length - 1}
              onMove={(delta) => move(index, delta)}
              onRemove={() => remove(block.id)}
            >
              {block.type === 'text' && (
                <Textarea
                  aria-label="Text"
                  value={block.text}
                  placeholder="Write something"
                  readOnly={!canEdit}
                  rows={Math.max(1, Math.ceil(block.text.length / 70))}
                  onChange={(event) => updateText(block.id, event.target.value)}
                  className="min-h-0 resize-none rounded-none border-0 p-0 text-lg leading-relaxed focus-visible:ring-0 md:text-lg dark:bg-transparent"
                  autoFocus={isNew(block.id)}
                />
              )}
              {block.type === 'video' && (
                <ComposerVideo
                  video={block.video}
                  onChange={(video) => setVideo(block.id, video)}
                />
              )}
              {block.type === 'file' && (
                <FileRow
                  name={files[block.fileId]?.name ?? 'File'}
                  detail={
                    files[block.fileId]?.pages
                      ? plural(files[block.fileId].pages ?? 0, 'page')
                      : 'PDF'
                  }
                  actions={
                    canEdit &&
                    !isNew(block.id) && (
                      <Link
                        href={`${lessonHref}/replace?file=${block.fileId}`}
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        Replace
                      </Link>
                    )
                  }
                />
              )}
              {block.type === 'empty' &&
                (block.kind === 'video' ? (
                  <VideoUpload
                    courseSlug={courseSlug}
                    onUploaded={(video) => setVideo(block.id, video)}
                  />
                ) : (
                  <EmptyBlock
                    kind={block.kind}
                    file={block.file}
                    onFile={(file) => attach(block.id, file)}
                  />
                ))}
            </BlockFrame>
          </React.Fragment>
        ))}
        {canEdit && <AddBlock onInsert={(kind) => insert(blocks.length, kind)} />}
      </div>
    </form>
  )
}

function blockLabel(block: ComposerBlock, files: Record<string, FileAsset>) {
  switch (block.type) {
    case 'text':
      return 'Text'
    case 'video':
      return 'Video'
    case 'file':
      return files[block.fileId]?.name ?? 'File'
    case 'empty':
      return insertChoices.find((choice) => choice.kind === block.kind)?.label ?? 'Block'
  }
}

function BlockFrame({
  label,
  canEdit,
  first,
  last,
  onMove,
  onRemove,
  children,
}: {
  label: string
  canEdit: boolean
  first: boolean
  last: boolean
  onMove: (delta: number) => void
  onRemove: () => void
  children: React.ReactNode
}) {
  return (
    <div className="group/block relative flex gap-2 sm:-ml-10">
      <div className="hidden w-8 shrink-0 flex-col items-center pt-2 sm:flex">
        {canEdit && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Reorder ${label}. Use the up and down arrow keys.`}
            className="cursor-grab text-muted-foreground opacity-0 group-focus-within/block:opacity-100 group-hover/block:opacity-100"
            onKeyDown={(event) => {
              if (event.key === 'ArrowUp' && !first) {
                event.preventDefault()
                onMove(-1)
              }
              if (event.key === 'ArrowDown' && !last) {
                event.preventDefault()
                onMove(1)
              }
            }}
          >
            <GripVerticalIcon className="size-4" />
          </Button>
        )}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
      {canEdit && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
          className="absolute top-1 -right-10 hidden opacity-0 group-focus-within/block:opacity-100 group-hover/block:opacity-100 lg:inline-flex"
        >
          <Trash2Icon />
        </Button>
      )}
    </div>
  )
}

function InsertMenu({
  trigger,
  onInsert,
}: {
  trigger: React.ReactElement
  onInsert: (kind: 'text' | NewKind) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent align="center" className="w-44">
        {insertChoices.map((choice) => (
          <DropdownMenuItem key={choice.kind} onClick={() => onInsert(choice.kind)}>
            <choice.icon aria-hidden />
            {choice.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** A line between two blocks with a "+" that shows on hover or focus. */
function InsertPoint({ onInsert }: { onInsert: (kind: 'text' | NewKind) => void }) {
  return (
    <div className="group/insert relative flex h-6 items-center">
      <InsertMenu
        onInsert={onInsert}
        trigger={
          <Button
            variant="ghost"
            aria-label="Add a block here"
            className="absolute inset-x-0 h-6 gap-0 rounded-none p-0 opacity-0 transition-opacity group-hover/insert:opacity-100 hover:bg-transparent focus-visible:opacity-100 focus-visible:ring-0 aria-expanded:bg-transparent aria-expanded:opacity-100 dark:hover:bg-transparent"
          >
            <span className="h-px flex-1 bg-border" />
            <span className="mx-2 flex size-5 items-center justify-center rounded-full border bg-background text-muted-foreground">
              <PlusIcon className="size-3.5" />
            </span>
            <span className="h-px flex-1 bg-border" />
          </Button>
        }
      />
    </div>
  )
}

/** The end of the lesson, where the next block usually goes. */
function AddBlock({ onInsert }: { onInsert: (kind: 'text' | NewKind) => void }) {
  return (
    <div className="pt-4">
      <InsertMenu
        onInsert={onInsert}
        trigger={
          <Button variant="ghost" className="text-muted-foreground">
            <PlusIcon data-icon="inline-start" />
            Add a block
          </Button>
        }
      />
    </div>
  )
}

function EmptyBlock({
  file,
  onFile,
}: {
  kind: 'file'
  file?: File
  onFile: (file: File | undefined) => void
}) {
  const input = React.useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed px-4 py-4">
      <UploadIcon aria-hidden className="size-4 text-muted-foreground" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{file ? file.name : 'Add a file'}</span>
        <span className="text-sm text-muted-foreground">
          {file
            ? 'Uploads when you save the draft.'
            : 'A PDF or worksheet learners can download, up to 20 MB.'}
        </span>
      </span>
      <Input
        ref={input}
        type="file"
        accept="application/pdf"
        className="sr-only w-px"
        aria-label="Choose a PDF"
        onChange={(event) => onFile(event.target.files?.[0])}
      />
      <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
        {file ? 'Choose another PDF' : 'Choose a PDF'}
      </Button>
    </div>
  )
}
