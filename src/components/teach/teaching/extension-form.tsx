'use client'

import { CalendarIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { toast } from 'sonner'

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

/** A YYYY-MM-DD day plus some days. */
function addDays(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const quickPicks = [
  { days: 1, label: '1 day' },
  { days: 3, label: '3 days' },
  { days: 7, label: '1 week' },
]

/**
 * One learner's deadline exception. The time of day stays the course's;
 * the instructor picks the day, or a quick pick counted from the course deadline.
 */
export function ExtensionForm({
  courseSlug,
  learnerId,
  assignmentId,
  learnerFirstName,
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
  courseDeadlineDay: string
  deadlineTime: string
  initialDay: string
  initialReason: string
  /** An extension is already in place; the form changes it. */
  extended: boolean
  backHref: string
}) {
  const router = useRouter()
  const [state, formAction, pending] = React.useActionState(grantExtensionAction, undefined)
  const [day, setDay] = React.useState(initialDay)
  const [open, setOpen] = React.useState(false)
  const [reason, setReason] = React.useState(initialReason)
  const [notify, setNotify] = React.useState(true)

  React.useEffect(() => {
    if (!state?.done) return
    toast.success(extended ? 'Extension updated' : 'Extension granted', {
      id: `extension-${learnerId}-${assignmentId}`,
      description: state.done,
    })
    router.push(backHref, { scroll: false })
  }, [state, extended, learnerId, assignmentId, backHref, router])

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Input type="hidden" name="courseSlug" value={courseSlug} />
      <Input type="hidden" name="learnerId" value={learnerId} />
      <Input type="hidden" name="assignmentId" value={assignmentId} />
      <Input type="hidden" name="day" value={day} />
      {notify && <Input type="hidden" name="notify" value="on" />}

      <Field>
        <FieldLabel htmlFor="individual-deadline">New due date for {learnerFirstName}</FieldLabel>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            id="individual-deadline"
            disabled={pending}
            className={buttonVariants({
              variant: 'outline',
              className: 'w-full justify-between font-normal',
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
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Extend by">
          <span className="mr-1 text-xs text-muted-foreground">Extend by</span>
          {quickPicks.map((pick) => {
            const value = addDays(courseDeadlineDay, pick.days)
            return (
              <Button
                key={pick.days}
                type="button"
                size="xs"
                variant={day === value ? 'secondary' : 'outline'}
                aria-pressed={day === value}
                disabled={pending}
                onClick={() => setDay(value)}
              >
                {pick.label}
              </Button>
            )
          })}
        </div>
      </Field>

      <Field>
        <FieldLabel htmlFor="extension-reason">
          Reason <span className="font-normal text-muted-foreground">(optional)</span>
        </FieldLabel>
        <Textarea
          id="extension-reason"
          name="reason"
          rows={2}
          maxLength={200}
          value={reason}
          disabled={pending}
          onChange={(event) => setReason(event.target.value)}
        />
        <FieldDescription>Shown to {learnerFirstName} with the new date.</FieldDescription>
      </Field>

      <Label className="font-normal">
        <Checkbox
          checked={notify}
          disabled={pending}
          onCheckedChange={(checked) => setNotify(checked === true)}
        />
        Email {learnerFirstName} about the new date
      </Label>

      {state?.error && <Notice live tone="warning" title={state.error} />}

      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
        <Link href={backHref} scroll={false} className={buttonVariants({ variant: 'outline' })}>
          Cancel
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : extended ? 'Update extension' : 'Grant extension'}
        </Button>
      </div>
    </form>
  )
}
