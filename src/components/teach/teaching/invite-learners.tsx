'use client'

import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'

import { inviteLearnersAction } from './actions'

/**
 * Invite by email. Invitations are saved to the roster and each new address
 * is emailed a link to the course.
 */
export function InviteLearners({
  courseSlug,
  courseTitle,
}: {
  courseSlug: string
  courseTitle: string
}) {
  const [state, formAction, pending] = React.useActionState(inviteLearnersAction, undefined)
  const [emails, setEmails] = React.useState('')
  // The last result stays until it's dismissed; a new submit brings a new one.
  const [dismissed, setDismissed] = React.useState<typeof state>(undefined)
  const shown = state === dismissed ? undefined : state
  const count = emails.split(/[\s,;]+/).filter((value) => value.includes('@')).length

  const reset = () => {
    setDismissed(state)
    if (state?.done) setEmails('')
  }

  return (
    <Popover onOpenChange={(open) => !open && shown?.done && reset()}>
      <PopoverTrigger className={buttonVariants({ size: 'lg' })}>Invite learners</PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-3 p-4">
        {shown?.done ? (
          <div className="flex flex-col gap-3">
            <p role="status" className="text-sm">
              {shown.done}
            </p>
            <Button variant="outline" className="w-fit" onClick={reset}>
              Invite more
            </Button>
          </div>
        ) : (
          <form action={formAction} className="flex flex-col gap-3">
            <Input type="hidden" name="courseSlug" value={courseSlug} />
            <Field>
              <FieldLabel htmlFor="invite-emails">Email addresses</FieldLabel>
              <Textarea
                id="invite-emails"
                name="emails"
                rows={3}
                value={emails}
                disabled={pending}
                onChange={(event) => setEmails(event.target.value)}
                placeholder="One per line"
              />
              <FieldDescription>
                We email each person a link to {courseTitle}. They join when they enroll.
              </FieldDescription>
            </Field>
            {shown?.error && <Notice live tone="warning" title={shown.error} />}
            <Button type="submit" disabled={count === 0 || pending} className="w-fit">
              {pending ? 'Saving…' : count > 1 ? `Invite ${count} people` : 'Invite'}
            </Button>
          </form>
        )}
      </PopoverContent>
    </Popover>
  )
}
