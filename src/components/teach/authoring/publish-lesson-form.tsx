'use client'

import Link from 'next/link'
import * as React from 'react'

import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { publishLessonAction } from './actions'

/**
 * 09 · The foot of the review dialog: an optional note that names the
 * version in the lesson's history, then Cancel and Publish. Publishing
 * returns to the lesson.
 */
export function PublishLessonForm({
  courseSlug,
  lessonSlug,
  cancelHref,
  canPublish,
  notice,
}: {
  courseSlug: string
  lessonSlug: string
  cancelHref: string
  canPublish: boolean
  /** Shown in place of the publish controls when the viewer can't publish. */
  notice?: React.ReactNode
}) {
  const [state, action, pending] = React.useActionState(publishLessonAction, idle)
  return (
    <form action={action} className="flex flex-col gap-4">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="lesson" value={lessonSlug} />
      {canPublish && (
        <Field>
          <FieldLabel htmlFor="change-note">
            Describe this version{' '}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input
            id="change-note"
            name="changeNote"
            maxLength={120}
            placeholder="For example, Reworded the opening"
          />
        </Field>
      )}
      <ActionMessage state={state} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        {notice && <p className="text-sm text-muted-foreground sm:mr-auto">{notice}</p>}
        <Link href={cancelHref} scroll={false} className={buttonVariants({ variant: 'outline' })}>
          {canPublish ? 'Cancel' : 'Close'}
        </Link>
        {canPublish && (
          <Button type="submit" disabled={pending}>
            {pending ? 'Publishing…' : 'Publish'}
          </Button>
        )}
      </div>
    </form>
  )
}
