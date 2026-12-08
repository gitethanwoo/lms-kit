'use client'

import { CalendarIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'

import { grantExtensionAction } from './actions'

function dateLabel(day: string, time: string) {
  const weekday = new Date(`${day}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })
  return `${weekday}, ${time}`
}

/**
 * One learner's deadline exception. The time of day stays the course's;
 * the instructor picks the day.
 */
export function ExtensionForm({
  courseSlug,
  learnerId,
  assignmentId,
  learnerFirstName,
  courseDeadlineLabel,
  courseDeadlineDay,
  deadlineTime,
  initialDay,
  initialReason,
  extended,
  backHref,
}: {
  courseSlug: string
  learnerId: string
  assignmentId: string
  learnerFirstName: string
  courseDeadlineLabel: string
  courseDeadlineDay: string
  deadlineTime: string
  initialDay: string
  initialReason: string
  /** An extension is already in place; the form changes it. */
  extended: boolean
  backHref: string
}) {
  const [state, formAction, pending] = React.useActionState(grantExtensionAction, undefined)
  const [day, setDay] = React.useState(initialDay)
  const [open, setOpen] = React.useState(false)
  const [reason, setReason] = React.useState(initialReason)
  const [notify, setNotify] = React.useState(true)
  const granted = Boolean(state?.done)
  // The page re-renders with the new extension; keep the wording from before it.
  const [wasExtended] = React.useState(extended)

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <Input type="hidden" name="courseSlug" value={courseSlug} />
      <Input type="hidden" name="learnerId" value={learnerId} />
      <Input type="hidden" name="assignmentId" value={assignmentId} />
      <Input type="hidden" name="day" value={day} />
      {notify && <Input type="hidden" name="notify" value="on" />}

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Course deadline</span>
        <span>{courseDeadlineLabel}</span>
      </div>

      <Field>
        <FieldLabel htmlFor="individual-deadline">Individual deadline</FieldLabel>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            id="individual-deadline"
            disabled={granted || pending}
            className={buttonVariants({
              variant: 'outline',
              size: 'lg',
              className: 'w-full max-w-xs justify-between font-normal',
            })}
          >
            {dateLabel(day, deadlineTime)}
            <CalendarIcon className="text-muted-foreground" />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              value={day}
              min={courseDeadlineDay}
              defaultMonth={day.slice(0, 7)}
              onValueChange={(value) => {
                if (typeof value === 'string' && value) {
                  setDay(value)
                  setOpen(false)
                }
              }}
            />
          </PopoverContent>
        </Popover>
      </Field>

      <Field>
        <FieldLabel htmlFor="extension-reason">Reason</FieldLabel>
        <Textarea
          id="extension-reason"
          name="reason"
          rows={3}
          maxLength={200}
          value={reason}
          disabled={granted || pending}
          onChange={(event) => setReason(event.target.value)}
        />
        <FieldDescription>
          {learnerFirstName} sees the new deadline on the assignment.
        </FieldDescription>
      </Field>

      <Field>
        <Label className="font-normal">
          <Checkbox
            checked={notify}
            disabled={granted || pending}
            onCheckedChange={(checked) => setNotify(checked === true)}
          />
          Notify {learnerFirstName}
        </Label>
        <FieldDescription>
          {notify
            ? `${learnerFirstName} gets an email with the new deadline.`
            : 'No email is sent.'}
        </FieldDescription>
      </Field>

      {state?.error && <Notice live tone="warning" title={state.error} />}

      {granted ? (
        <div className="flex flex-col gap-3">
          <Notice
            live
            tone="success"
            title={wasExtended ? 'Extension updated' : 'Extension granted'}
          >
            {state?.done}
          </Notice>
          <Link
            href={backHref}
            className={buttonVariants({ variant: 'outline', className: 'w-fit' })}
          >
            Back to roster
          </Link>
        </div>
      ) : (
        <Button type="submit" size="lg" className="w-fit" disabled={pending}>
          {pending ? 'Saving…' : wasExtended ? 'Update extension' : 'Grant extension'}
        </Button>
      )}
    </form>
  )
}
