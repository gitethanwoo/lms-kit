'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { archiveLessonAction } from './actions'

/** Archives a lesson, or brings it back. Only what is published changes; drafts stay drafts. */
export function ArchiveButton({
  courseSlug,
  lessonSlug,
  archive,
  children,
  variant,
  size = 'lg',
}: {
  courseSlug: string
  lessonSlug: string
  /** True to archive, false to restore. */
  archive: boolean
  children: React.ReactNode
  variant?: React.ComponentProps<typeof Button>['variant']
  size?: React.ComponentProps<typeof Button>['size']
}) {
  const [state, action, pending] = React.useActionState(archiveLessonAction, idle)
  return (
    <form action={action} className="flex flex-wrap items-center justify-end gap-3">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="lesson" value={lessonSlug} />
      <Input type="hidden" name="archived" value={String(archive)} />
      {state.error && <ActionMessage state={state} />}
      <Button type="submit" variant={variant} size={size} disabled={pending}>
        {pending ? (archive ? 'Archiving…' : 'Restoring…') : children}
      </Button>
    </form>
  )
}
