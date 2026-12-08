'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { publishLessonAction } from './actions'

/**
 * 09 · Publishes the lesson's draft, then returns to the lesson. The note
 * names the version in the lesson's history.
 */
export function PublishLessonButton({
  courseSlug,
  lessonSlug,
}: {
  courseSlug: string
  lessonSlug: string
}) {
  const [state, action, pending] = React.useActionState(publishLessonAction, idle)
  return (
    <form action={action} className="flex flex-col gap-3">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="lesson" value={lessonSlug} />
      <div className="flex flex-wrap items-end gap-3">
        <Field className="min-w-60 flex-1">
          <FieldLabel htmlFor="change-note">What changed (optional)</FieldLabel>
          <Input
            id="change-note"
            name="changeNote"
            maxLength={120}
            placeholder="For example, Reworded the opening"
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Publishing…' : 'Publish lesson'}
        </Button>
      </div>
      <ActionMessage state={state} />
    </form>
  )
}
