'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'

import { completeLessonAction, enrollAction, type ActionResult } from './actions'

/** A one-button form for an action that moves the learner on, with its error in words. */
function ActionButton({
  action,
  label,
  pendingLabel,
  wide,
  className,
}: {
  action: () => Promise<ActionResult>
  label: string
  pendingLabel: string
  /** Fill the width of its container, as in a course page's side card. */
  wide?: boolean
  className?: string
}) {
  const [state, formAction, pending] = React.useActionState<ActionResult>(action, {})
  return (
    <form action={formAction} className={className}>
      <div className={wide ? 'flex flex-col gap-2' : 'flex flex-col items-start gap-2'}>
        <Button type="submit" size="lg" disabled={pending} className={wide ? 'w-full' : undefined}>
          {pending ? pendingLabel : label}
        </Button>
        {state.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
      </div>
    </form>
  )
}

export function EnrollButton({ courseSlug, wide }: { courseSlug: string; wide?: boolean }) {
  return (
    <ActionButton
      wide={wide}
      action={() => enrollAction(courseSlug)}
      label="Join course"
      pendingLabel="Joining…"
    />
  )
}

export function CompleteLessonButton({
  courseSlug,
  lessonSlug,
}: {
  courseSlug: string
  lessonSlug: string
}) {
  return (
    <ActionButton
      action={() => completeLessonAction(courseSlug, lessonSlug)}
      label="Complete lesson"
      pendingLabel="Saving…"
    />
  )
}
