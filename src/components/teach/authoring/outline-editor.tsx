'use client'

import { CornerDownLeftIcon, GripVerticalIcon, MoreHorizontalIcon, PlusIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { ItemIcon } from '@/components/lms/item-icon'
import { PageHeader } from '@/components/shell/page'
import { PublishStateBadge, StateBadge } from '@/components/lms/status-badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Kbd } from '@/components/ui/kbd'
import { itemKindLabels, lessonFormatLabels } from '@/lms/format'
import type { Module, OutlineItem } from '@/lms/types'

type Row = OutlineItem & { href?: string; isNew?: boolean }
type EditableModule = Omit<Module, 'items'> & { items: Row[] }

/**
 * 03 · Plan the outline. Rows reorder with the grip (arrow keys or the row
 * menu) and lessons are added inline. Changes stay on this page until the
 * outline is saved to Payload.
 */
export function OutlineEditor({
  modules: initial,
  title,
  nav,
}: {
  modules: EditableModule[]
  title: string
  /** Course navigation, rendered under the title. */
  nav?: React.ReactNode
}) {
  const [modules, setModules] = React.useState(initial)
  const nextId = React.useRef(1)
  const [adding, setAdding] = React.useState<string | null>(null)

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

  function addLesson(moduleId: string, title: string) {
    setModules((current) =>
      current.map((module) =>
        module.id === moduleId
          ? {
              ...module,
              items: [
                ...module.items,
                {
                  slug: `new-${nextId.current++}`,
                  title,
                  kind: 'lesson',
                  format: 'reading',
                  state: 'draft',
                  isNew: true,
                },
              ],
            }
          : module,
      ),
    )
  }

  function addModule() {
    const number = String(modules.length + 1).padStart(2, '0')
    const id = `module-${nextId.current++}`
    setModules((current) => [...current, { id, number, title: 'Untitled module', items: [] }])
    setAdding(id)
  }

  return (
    <>
      <PageHeader
        title={title}
        actions={
          <Button variant="outline" size="lg" onClick={addModule}>
            <PlusIcon data-icon="inline-start" />
            Add module
          </Button>
        }
      >
        {nav}
      </PageHeader>
      <div className="flex flex-col">
      {modules.map((module) => (
        <section key={module.id} aria-labelledby={`${module.id}-title`} className="border-b py-6 first:pt-0">
          <h2 id={`${module.id}-title`} className="mb-3 flex items-baseline gap-4 text-lg font-semibold">
            <span className="text-muted-foreground tabular-nums">{module.number}</span>
            {module.title}
          </h2>
          <ol className="flex flex-col">
            {module.items.map((item, index) => (
              <li key={item.slug}>
                <OutlineRow
                  item={item}
                  first={index === 0}
                  last={index === module.items.length - 1}
                  onMove={(delta) => move(module.id, index, delta)}
                />
              </li>
            ))}
          </ol>
          {adding === module.id ? (
            <AddLessonField
              onAdd={(title) => addLesson(module.id, title)}
              onDone={() => setAdding(null)}
            />
          ) : (
            <Button
              variant="ghost"
              className="mt-1 w-fit text-muted-foreground"
              onClick={() => setAdding(module.id)}
            >
              <PlusIcon data-icon="inline-start" />
              {module.items.length === 0 ? 'Add first lesson' : 'Add lesson'}
            </Button>
          )}
        </section>
      ))}
      </div>
    </>
  )
}

function OutlineRow({
  item,
  first,
  last,
  onMove,
}: {
  item: Row
  first: boolean
  last: boolean
  onMove: (delta: number) => void
}) {
  const kind = item.kind === 'lesson' && item.format ? lessonFormatLabels[item.format] : itemKindLabels[item.kind]

  return (
    <div className="group flex min-h-12 items-center gap-2 rounded-md px-1 hover:bg-muted/50">
      <button
        type="button"
        aria-label={`Reorder ${item.title}. Use the up and down arrow keys.`}
        className="flex size-8 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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
      </button>
      <ItemIcon kind={item.kind} format={item.format} className="size-4 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        {item.href ? (
          <Link href={item.href} className="truncate font-medium hover:underline">
            {item.title}
          </Link>
        ) : (
          <span className="truncate font-medium">{item.title}</span>
        )}
        <span className="text-sm text-muted-foreground">{kind}</span>
        {item.isNew ? (
          <StateBadge>Not saved</StateBadge>
        ) : (
          (item.state !== 'published' || item.hasDraft) && (
            <PublishStateBadge state={item.state} hasDraft={item.hasDraft} />
          )
        )}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" aria-label={`More actions for ${item.title}`} />}
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {item.href && <DropdownMenuItem render={<Link href={item.href} />}>Open</DropdownMenuItem>}
          <DropdownMenuItem disabled={first} onClick={() => onMove(-1)}>
            Move up
          </DropdownMenuItem>
          <DropdownMenuItem disabled={last} onClick={() => onMove(1)}>
            Move down
          </DropdownMenuItem>
          {item.kind === 'lesson' && item.state === 'published' && item.href && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href={`${item.href}/archive`} />}>Archive lesson</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function AddLessonField({ onAdd, onDone }: { onAdd: (title: string) => void; onDone: () => void }) {
  const [value, setValue] = React.useState('')
  const id = React.useId()

  return (
    <div className="mt-1 flex flex-col gap-1.5">
      <div className="flex items-center gap-2 rounded-md border bg-background px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <ItemIcon kind="lesson" format="reading" className="size-4 shrink-0 text-muted-foreground" />
        <label htmlFor={id} className="sr-only">
          New lesson title
        </label>
        <input
          id={id}
          autoFocus
          value={value}
          placeholder="Lesson title"
          className="h-11 min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              const title = value.trim()
              if (title) {
                onAdd(title)
                setValue('')
              } else {
                onDone()
              }
            }
            if (event.key === 'Escape') onDone()
          }}
          onBlur={() => {
            if (!value.trim()) onDone()
          }}
        />
        <Kbd aria-hidden>
          <CornerDownLeftIcon />
        </Kbd>
      </div>
      <p className="px-1 text-sm text-muted-foreground">Press Enter to add another lesson</p>
    </div>
  )
}
