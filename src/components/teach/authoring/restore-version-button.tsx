'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { restoreVersionAction } from './actions'

/** 33 · Copies a version into a new draft, then opens the lesson. */
export function RestoreVersionButton({
  courseSlug,
  lessonSlug,
  versionId,
}: {
  courseSlug: string
  lessonSlug: string
  versionId: string
}) {
  const [state, action, pending] = React.useActionState(restoreVersionAction, idle)
  return (
    <form action={action} className="flex flex-col items-start gap-3">
      <input type="hidden" name="course" value={courseSlug} />
      <input type="hidden" name="lesson" value={lessonSlug} />
      <input type="hidden" name="version" value={versionId} />
      <ActionMessage state={state} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? 'Restoring…' : 'Restore as draft'}
      </Button>
    </form>
  )
}
