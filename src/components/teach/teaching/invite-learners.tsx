'use client'

import * as React from 'react'

import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'

/** Invite by email. Sending isn't wired yet, so the popover says so. */
export function InviteLearners({ courseTitle }: { courseTitle: string }) {
  const [emails, setEmails] = React.useState('')
  const [queued, setQueued] = React.useState<number | null>(null)
  const count = emails.split(/[\s,;]+/).filter((value) => value.includes('@')).length

  return (
    <Popover onOpenChange={(open) => !open && setQueued(null)}>
      <PopoverTrigger className={buttonVariants({ size: 'lg' })}>Invite learners</PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-3 p-4">
        {queued === null ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              setQueued(count)
              setEmails('')
            }}
          >
            <Field>
              <FieldLabel htmlFor="invite-emails">Email addresses</FieldLabel>
              <Textarea
                id="invite-emails"
                rows={3}
                value={emails}
                onChange={(event) => setEmails(event.target.value)}
                placeholder="One per line"
              />
              <FieldDescription>They join {courseTitle} when they accept.</FieldDescription>
            </Field>
            <Button type="submit" disabled={count === 0} className="w-fit">
              Send {count > 1 ? `${count} invitations` : 'invitation'}
            </Button>
          </form>
        ) : (
          <p role="status" className="text-sm">
            {queued} {queued === 1 ? 'invitation is' : 'invitations are'} ready. Email isn’t connected in this
            demo, so nothing was sent.
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
