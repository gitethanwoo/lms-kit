'use client'

import { CalendarIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'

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
  learnerFirstName,
  courseDeadlineLabel,
  courseDeadlineDay,
  deadlineTime,
  initialDay,
  initialReason,
  backHref,
}: {
  learnerFirstName: string
  courseDeadlineLabel: string
  courseDeadlineDay: string
  deadlineTime: string
  initialDay: string
  initialReason: string
  backHref: string
}) {
  const [day, setDay] = React.useState(initialDay)
  const [open, setOpen] = React.useState(false)
  const [reason, setReason] = React.useState(initialReason)
  const [notify, setNotify] = React.useState(true)
  const [granted, setGranted] = React.useState(false)

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        setGranted(true)
      }}
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Course deadline</span>
        <span>{courseDeadlineLabel}</span>
      </div>

      <Field>
        <FieldLabel htmlFor="individual-deadline">Individual deadline</FieldLabel>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            id="individual-deadline"
            disabled={granted}
            className={buttonVariants({ variant: 'outline', size: 'lg', className: 'w-full max-w-xs justify-between font-normal' })}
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
          rows={3}
          value={reason}
          disabled={granted}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>

      <Field orientation="horizontal">
        <Checkbox
          id="notify-learner"
          checked={notify}
          disabled={granted}
          onCheckedChange={(checked) => setNotify(checked === true)}
        />
        <FieldLabel htmlFor="notify-learner" className="font-normal">
          Notify {learnerFirstName}
        </FieldLabel>
      </Field>

      {granted ? (
        <div className="flex flex-col gap-3">
          <Notice live tone="success" title="Extension granted">
            {learnerFirstName}’s deadline is now {dateLabel(day, deadlineTime)}.
            {notify && ` ${learnerFirstName} will be told when email is connected.`}
          </Notice>
          <Link href={backHref} className={buttonVariants({ variant: 'outline', className: 'w-fit' })}>
            Back to roster
          </Link>
        </div>
      ) : (
        <Button type="submit" size="lg" className="w-fit">
          Grant extension
        </Button>
      )}
    </form>
  )
}
