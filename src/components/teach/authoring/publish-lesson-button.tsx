'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { publishLessonAction } from './actions'

/** 09 · Publishes the lesson's draft, then returns to the lesson. */
export function PublishLessonButton({
  courseSlug,
  lessonSlug,
}: {
  courseSlug: string
  lessonSlug: string
}) {
  const [state, action, pending] = React.useActionState(publishLessonAction, idle)
  return (
    <form action={action} className="flex flex-wrap items-center justify-end gap-3">
      <input type="hidden" name="course" value={courseSlug} />
      <input type="hidden" name="lesson" value={lessonSlug} />
      <ActionMessage state={state} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? 'Publishing…' : 'Publish lesson'}
      </Button>
    </form>
  )
}
