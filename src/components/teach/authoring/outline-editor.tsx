'use client'

import {
  CornerDownLeftIcon,
  GripVerticalIcon,
  LockIcon,
  MoreHorizontalIcon,
  PlusIcon,
} from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { ItemIcon } from '@/components/lms/item-icon'
import { PublishStateBadge } from '@/components/lms/status-badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Kbd } from '@/components/ui/kbd'
import { Label } from '@/components/ui/label'
import { formatDateTime, itemKindLabels, lessonFormatLabels } from '@/lms/format'
import type { ItemKind, Module, OutlineItem } from '@/lms/types'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { addOutlineItemAction, saveOutlineAction } from './actions'
import { EditorHeader } from './editor-header'

type Row = OutlineItem & { href: string }
type EditableModule = Omit<Module, 'items'> & { items: Row[]; saved: boolean }

export type OutlineModule = Omit<Module, 'items'> & { items: Row[] }

const rowKey = (item: Pick<OutlineItem, 'kind' | 'id'>) => `${item.kind}:${item.id}`

function toInput(modules: EditableModule[]) {
  return JSON.stringify(
    modules.map((module) => ({
      id: module.saved ? module.id : undefined,
      title: module.title,
      items: module.items.map(({ kind, id }) => ({ kind, id })),
    })),
  )
}

function editable(modules: OutlineModule[]): EditableModule[] {
  return modules.map((module) => ({ ...module, saved: true }))
}

/**
 * 03 · Plan the outline. Rows reorder with the grip (arrow keys) or the row
 * menu, modules are renamed in place, and lessons, quizzes and assignments
 * are added inline as drafts. Reordering is saved as a course draft until the
 * course is published.
 */
export function OutlineEditor({
  courseSlug,
  modules: initial,
  version,
  course,
  title,
  nav,
  previewHref,
  notice,
  canEdit,
  canPublish,
  instructor,
}: {
  courseSlug: string
  modules: OutlineModule[]
  /** Changes whenever the saved outline changes; the editor then starts over from it. */
  version: string
  course: { state: 'draft' | 'published'; hasDraft?: boolean; updatedAt: string }
  title: string
  nav?: React.ReactNode
  previewHref?: string
  notice?: React.ReactNode
  canEdit: boolean
  canPublish: boolean
  instructor: string
}) {
  const [modules, setModules] = React.useState(() => editable(initial))
  const [shown, setShown] = React.useState(version)
  if (shown !== version) {
    setShown(version)
    setModules(editable(initial))
  }
  const nextId = React.useRef(1)
  const [adding, setAdding] = React.useState<string | null>(null)
  const [saveState, saveAction, saving] = React.useActionState(saveOutlineAction, idle)
  const [addState, addAction, addPending] = React.useActionState(addOutlineItemAction, idle)

  const dirty = toInput(modules) !== toInput(editable(initial))
  const outline = toInput(modules)

  function move(moduleId: string, index: number, delta: number) {
    setModules((current) =>
      current.map((module) => {
        if (module.id !== moduleId) return module
        const target = index + delta
        if (target < 0 || target >= module.items.length) return module
        const items = [...module.items]
        const [item] = items.splice(index, 1)
        items.splice(target, 0, item)
        return { ...module, items }
      }),
    )
  }

  function rename(moduleId: string, value: string) {
    setModules((current) =>
      current.map((module) => (module.id === moduleId ? { ...module, title: value } : module)),
    )
  }

  function addItem(moduleIndex: number, kind: ItemKind, itemTitle: string) {
    const form = new FormData()
    form.set('course', courseSlug)
    form.set('outline', outline)
    form.set('module', String(moduleIndex))
    form.set('kind', kind)
    form.set('title', itemTitle)
    React.startTransition(() => addAction(form))
  }

  function addModule() {
    const number = String(modules.length + 1).padStart(2, '0')
    const id = `new-module-${nextId.current++}`
    setModules((current) => [
      ...current,
      { id, number, title: 'Untitled module', items: [], saved: false },
    ])
  }

  const meta = dirty
    ? 'Unsaved changes'
    : course.state === 'draft' || course.hasDraft
      ? `Saved ${formatDateTime(course.updatedAt)}`
      : undefined
  const canPublishNow = canPublish && (dirty || course.state === 'draft' || course.hasDraft)

  return (
    <>
      <EditorHeader
        title={title}
        state={<PublishStateBadge state={course.state} hasDraft={course.hasDraft} />}
        meta={meta}
        tabs={nav}
        previewHref={previewHref}
        actions={
          canEdit && (
            <form action={saveAction} className="flex flex-wrap items-center gap-2">
              <Input type="hidden" name="course" value={courseSlug} />
              <Input type="hidden" name="outline" value={outline} />
              <Button
                type="submit"
                name="intent"
                value="draft"
                variant="outline"
                size="lg"
                disabled={saving || !dirty}
              >
                {saving ? 'Saving…' : 'Save draft'}
              </Button>
              {canPublishNow && (
                <Button type="submit" name="intent" value="publish" size="lg" disabled={saving}>
                  {course.state === 'draft' ? 'Publish course' : 'Publish changes'}
                </Button>
              )}
            </form>
          )
        }
      />
      {notice}
      {canEdit && !canPublish && (
        <p className="text-sm text-muted-foreground">
          Outline changes are saved as a draft. {instructor} publishes the course.
        </p>
      )}
      <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
        <ActionMessage state={saveState} pending={saving} />
        <ActionMessage state={addState} pending={addPending} />
      </div>
      <div className="flex flex-col">
        {modules.map((module, moduleIndex) => (
          <section
            key={module.id}
            aria-labelledby={`${module.id}-title`}
            className="border-b py-6 first:pt-0"
          >
            <h2
              id={`${module.id}-title`}
              className="mb-3 flex items-baseline gap-4 text-lg font-semibold"
            >
              <span className="text-muted-foreground tabular-nums">{module.number}</span>
              {canEdit ? (
                <Input
                  aria-label={`Module ${module.number} title`}
                  value={module.title}
                  maxLength={120}
                  onChange={(event) => rename(module.id, event.target.value)}
                  className="min-w-0 flex-1 rounded-md bg-transparent px-1 -mx-1 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              ) : (
                module.title
              )}
            </h2>
            {module.items.length === 0 && !canEdit && (
              <p className="text-sm text-muted-foreground">Nothing in this module yet.</p>
            )}
            <ol className="flex flex-col">
              {module.items.map((item, index) => (
                <li key={rowKey(item)}>
                  <OutlineRow
                    item={item}
                    first={index === 0}
                    last={index === module.items.length - 1}
                    canEdit={canEdit}
                    onMove={(delta) => move(module.id, index, delta)}
                  />
                </li>
              ))}
            </ol>
            {canEdit &&
              (adding === module.id ? (
                <AddItemField
                  pending={addPending}
                  onAdd={(kind, itemTitle) => addItem(moduleIndex, kind, itemTitle)}
                  onDone={() => setAdding(null)}
                />
              ) : (
                <Button
                  variant="ghost"
                  className="mt-1 w-fit text-muted-foreground"
                  onClick={() => setAdding(module.id)}
                >
                  <PlusIcon data-icon="inline-start" />
                  {module.items.length === 0 ? 'Add first item' : 'Add an item'}
                </Button>
              ))}
          </section>
        ))}
        {canEdit && (
          <Button variant="outline" className="mt-6 w-fit" onClick={addModule}>
            <PlusIcon data-icon="inline-start" />
            Add module
          </Button>
        )}
      </div>
    </>
  )
}

function OutlineRow({
  item,
  first,
  last,
  canEdit,
  onMove,
}: {
  item: Row
  first: boolean
  last: boolean
  canEdit: boolean
  onMove: (delta: number) => void
}) {
  const kind =
    item.kind === 'lesson' && item.format
      ? lessonFormatLabels[item.format]
      : itemKindLabels[item.kind]

  return (
    <div className="group flex min-h-12 items-center gap-2 rounded-md px-1 hover:bg-muted/50">
      {canEdit ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Reorder ${item.title}. Use the up and down arrow keys.`}
          className="hidden cursor-grab text-muted-foreground sm:inline-flex"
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
      ) : (
        <span className="hidden size-8 shrink-0 sm:block" />
      )}
      <ItemIcon
        kind={item.kind}
        format={item.format}
        className="size-4 shrink-0 text-muted-foreground"
      />
      <div className="flex min-w-0 flex-1 flex-col py-1.5">
        <Link href={item.href} className="truncate font-medium hover:underline">
          {item.title}
        </Link>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground sm:hidden">
          {item.state !== 'published' || item.hasDraft ? (
            <>
              {kind}
              <PublishStateBadge state={item.state} hasDraft={item.hasDraft} />
            </>
          ) : (
            `${kind} · Published`
          )}
        </span>
        {item.releaseAfter && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <LockIcon aria-hidden className="size-3" />
            Unlocks after an earlier lesson is done
          </span>
        )}
      </div>
      <span className="hidden w-28 shrink-0 text-sm text-muted-foreground sm:block">{kind}</span>
      <span className="hidden w-44 shrink-0 justify-end sm:flex">
        {item.state !== 'published' || item.hasDraft ? (
          <PublishStateBadge state={item.state} hasDraft={item.hasDraft} />
        ) : (
          <span className="text-sm text-muted-foreground">Published</span>
        )}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon" aria-label={`More actions for ${item.title}`} />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem render={<Link href={item.href} />}>Open</DropdownMenuItem>
          {canEdit && (
            <>
              <DropdownMenuItem disabled={first} onClick={() => onMove(-1)}>
                Move up
              </DropdownMenuItem>
              <DropdownMenuItem disabled={last} onClick={() => onMove(1)}>
                Move down
              </DropdownMenuItem>
            </>
          )}
          {item.kind === 'lesson' && item.state === 'published' && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href={`${item.href}/archive`} />}>
                Archive lesson
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

const kinds: { kind: ItemKind; label: string; placeholder: string }[] = [
  { kind: 'lesson', label: 'Lesson', placeholder: 'Lesson title' },
  { kind: 'quiz', label: 'Quiz', placeholder: 'Quiz title' },
  { kind: 'assignment', label: 'Assignment', placeholder: 'Assignment title' },
]

function AddItemField({
  pending,
  onAdd,
  onDone,
}: {
  pending: boolean
  onAdd: (kind: ItemKind, title: string) => void
  onDone: () => void
}) {
  const [value, setValue] = React.useState('')
  const [kind, setKind] = React.useState<ItemKind>('lesson')
  const id = React.useId()
  const choice = kinds.find((option) => option.kind === kind) ?? kinds[0]

  return (
    <div className="mt-1 flex flex-col gap-1.5">
      <div role="radiogroup" aria-label="Kind of item" className="flex gap-1">
        {kinds.map((option) => (
          <Button
            key={option.kind}
            type="button"
            role="radio"
            aria-checked={option.kind === kind}
            variant={option.kind === kind ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setKind(option.kind)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-md border bg-background px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <ItemIcon kind={kind} format="reading" className="size-4 shrink-0 text-muted-foreground" />
        <Label htmlFor={id} className="sr-only">
          New {choice.label.toLowerCase()} title
        </Label>
        <Input
          id={id}
          autoFocus
          value={value}
          maxLength={120}
          placeholder={choice.placeholder}
          disabled={pending}
          className="h-11 min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              const title = value.trim()
              if (title) {
                onAdd(kind, title)
                setValue('')
              } else {
                onDone()
              }
            }
            if (event.key === 'Escape') onDone()
          }}
        />
        <Kbd aria-hidden>
          <CornerDownLeftIcon />
        </Kbd>
      </div>
      <p className="px-1 text-sm text-muted-foreground">
        {pending ? 'Adding…' : 'Press Enter to add it as a draft. Escape closes this field.'}
      </p>
    </div>
  )
}
