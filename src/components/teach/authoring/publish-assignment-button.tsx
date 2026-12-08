'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { publishAssignmentAction } from './actions'

/** 30 · Publishes the assignment's draft, rubric included. */
export function PublishAssignmentButton({
  courseSlug,
  assignmentSlug,
  children,
  size = 'default',
}: {
  courseSlug: string
  assignmentSlug: string
  children: React.ReactNode
  size?: React.ComponentProps<typeof Button>['size']
}) {
  const [state, action, pending] = React.useActionState(publishAssignmentAction, idle)
  return (
    <form action={action} className="flex flex-wrap items-center justify-end gap-3">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="assignment" value={assignmentSlug} />
      <ActionMessage state={state} />
      <Button type="submit" size={size} disabled={pending}>
        {pending ? 'Publishing…' : children}
      </Button>
    </form>
  )
}
