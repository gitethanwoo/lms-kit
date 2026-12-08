'use client'

import {
  CirclePlayIcon,
  FileTextIcon,
  GripVerticalIcon,
  ListChecksIcon,
  PlayIcon,
  PlusIcon,
  TextIcon,
  Trash2Icon,
  type LucideIcon,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import * as React from 'react'

import { FileRow } from '@/components/lms/file-row'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatDuration, plural } from '@/lms/format'
import type { FileAsset, LessonBlock } from '@/lms/types'
import { cn } from '@/lib/utils'

type NewKind = 'video' | 'file' | 'question'

type ComposerBlock = LessonBlock | { type: 'empty'; id: string; kind: NewKind }

const insertChoices: { kind: 'text' | NewKind; label: string; icon: LucideIcon }[] = [
  { kind: 'text', label: 'Text', icon: TextIcon },
  { kind: 'video', label: 'Video', icon: CirclePlayIcon },
  { kind: 'file', label: 'File', icon: FileTextIcon },
  { kind: 'question', label: 'Question', icon: ListChecksIcon },
]

/**
 * 05 · Compose a lesson: a single column of blocks with an insertion point
 * between any two. Edits stay in the page until autosave is wired.
 */
export function LessonComposer({
  blocks: initial,
  files,
  lessonHref,
}: {
  blocks: LessonBlock[]
  files: Record<string, FileAsset>
  /** The lesson's editor path; file blocks link to its replace flow. */
  lessonHref: string
}) {
  const [blocks, setBlocks] = React.useState<ComposerBlock[]>(initial)
  // The chooser opens at the end of the lesson, where the next block usually goes.
  const nextId = React.useRef(1)
  const [insertAt, setInsertAt] = React.useState<number | null>(initial.length)

  function insert(index: number, kind: 'text' | NewKind) {
    const id = `new-${nextId.current++}`
    const block: ComposerBlock = kind === 'text' ? { type: 'text', id, text: '' } : { type: 'empty', id, kind }
    setBlocks((current) => [...current.slice(0, index), block, ...current.slice(index)])
    setInsertAt(null)
  }

  function remove(id: string) {
    setBlocks((current) => current.filter((block) => block.id !== id))
  }

  function updateText(id: string, text: string) {
    setBlocks((current) => current.map((block) => (block.id === id && block.type === 'text' ? { ...block, text } : block)))
  }

  return (
    <div className="flex max-w-3xl flex-col" aria-label="Lesson content">
      {blocks.map((block, index) => (
        <React.Fragment key={block.id}>
          <InsertPoint
            open={insertAt === index}
            onOpen={() => setInsertAt(index)}
            onClose={() => setInsertAt(null)}
            onInsert={(kind) => insert(index, kind)}
          />
          <BlockFrame
            label={blockLabel(block, files)}
            draggable={block.type !== 'text'}
            onRemove={() => remove(block.id)}
          >
            {block.type === 'text' && (
              <textarea
                aria-label="Text"
                value={block.text}
                placeholder="Write something"
                rows={Math.max(1, Math.ceil(block.text.length / 70))}
                onChange={(event) => updateText(block.id, event.target.value)}
                className="w-full resize-none bg-transparent text-lg leading-relaxed outline-none placeholder:text-muted-foreground"
                autoFocus={block.id.startsWith('new-')}
              />
            )}
            {block.type === 'video' && (
              <div className="relative aspect-[21/9] overflow-hidden rounded-lg bg-muted">
                <Image src={block.poster.src} alt={block.poster.alt} fill sizes="48rem" className="object-cover" />
                <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-background/90 px-2 py-1 text-sm font-medium tabular-nums">
                  <PlayIcon aria-hidden className="size-3.5 fill-current" />
                  {formatDuration(block.durationSeconds)}
                </span>
              </div>
            )}
            {block.type === 'file' && (
              <FileRow
                name={files[block.fileId]?.name ?? block.fileId}
                detail={files[block.fileId] ? plural(files[block.fileId].pages, 'page') : undefined}
                actions={
                  <Link
                    href={`${lessonHref}/replace?file=${block.fileId}`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    Replace
                  </Link>
                }
              />
            )}
            {block.type === 'empty' && <EmptyBlock kind={block.kind} />}
          </BlockFrame>
        </React.Fragment>
      ))}
      <InsertPoint
        open={insertAt === blocks.length}
        onOpen={() => setInsertAt(blocks.length)}
        onClose={() => setInsertAt(null)}
        onInsert={(kind) => insert(blocks.length, kind)}
      />
    </div>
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
  draggable,
  onRemove,
  children,
}: {
  label: string
  draggable: boolean
  onRemove: () => void
  children: React.ReactNode
}) {
  return (
    <div className="group/block relative flex gap-2 sm:-ml-10">
      <div className="hidden w-8 shrink-0 flex-col items-center pt-2 sm:flex">
        {draggable && (
          <button
            type="button"
            aria-label={`Reorder ${label}`}
            className="flex size-8 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <GripVerticalIcon className="size-4" />
          </button>
        )}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove ${label}`}
        onClick={onRemove}
        className="absolute top-1 -right-10 hidden opacity-0 group-focus-within/block:opacity-100 group-hover/block:opacity-100 lg:inline-flex"
      >
        <Trash2Icon />
      </Button>
    </div>
  )
}

function InsertPoint({
  open,
  onOpen,
  onClose,
  onInsert,
}: {
  open: boolean
  onOpen: () => void
  onClose: () => void
  onInsert: (kind: 'text' | NewKind) => void
}) {
  if (!open) {
    return (
      <div className="group/insert relative flex h-6 items-center">
        <button
          type="button"
          onClick={onOpen}
          aria-label="Add a block here"
          className="absolute inset-x-0 flex h-6 items-center opacity-0 transition-opacity group-hover/insert:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
        >
          <span className="h-px flex-1 bg-primary" />
          <span className="mx-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <PlusIcon className="size-3.5" />
          </span>
          <span className="h-px flex-1 bg-primary" />
        </button>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col gap-3 py-3"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <div className="flex items-center" aria-hidden>
        <span className="h-px flex-1 bg-primary" />
        <span className="mx-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <PlusIcon className="size-3.5" />
        </span>
        <span className="h-px flex-1 bg-primary" />
      </div>
      <div role="group" aria-label="Insert a block" className="mx-auto grid w-full max-w-md grid-cols-4 gap-2 rounded-lg border bg-popover p-2 shadow-sm">
        {insertChoices.map((choice) => (
          <button
            key={choice.kind}
            type="button"
            onClick={() => onInsert(choice.kind)}
            className="flex flex-col items-center gap-1.5 rounded-md px-2 py-3 text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <choice.icon aria-hidden className="size-5 text-muted-foreground" />
            {choice.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function EmptyBlock({ kind }: { kind: NewKind }) {
  const copy = {
    video: { title: 'Add a video', detail: 'Upload a video. Captions are created after it processes.' },
    file: { title: 'Add a file', detail: 'Upload a PDF or worksheet learners can download.' },
    question: { title: 'Add a question', detail: 'A single check-in question inside the lesson.' },
  }[kind]
  return (
    <div className={cn('flex flex-col items-start gap-1 rounded-lg border border-dashed px-4 py-5')}>
      <span className="text-sm font-medium">{copy.title}</span>
      <span className="text-sm text-muted-foreground">{copy.detail}</span>
    </div>
  )
}
