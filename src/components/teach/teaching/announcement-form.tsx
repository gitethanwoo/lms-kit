'use client'

import { ArrowUpRightIcon, ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { SaveState } from '@/components/lms/status-badge'
import { PageActions } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

/** Compose an announcement to everyone enrolled. Posting isn't wired yet. */
export function AnnouncementForm({
  audiences,
  initialSubject,
  initialMessage,
  savedLabel,
  linked,
  listHref,
}: {
  audiences: { value: string; label: string }[]
  initialSubject: string
  initialMessage: string
  savedLabel?: string
  linked?: { title: string; detail: string; href: string }
  listHref: string
}) {
  const [audience, setAudience] = React.useState(audiences[0]?.value ?? '')
  const [subject, setSubject] = React.useState(initialSubject)
  const [message, setMessage] = React.useState(initialMessage)
  const [posted, setPosted] = React.useState(false)
  const [edited, setEdited] = React.useState(false)
  const ready = subject.trim() && message.trim()

  return (
    <form
      className="flex max-w-3xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        setPosted(true)
      }}
    >
      <Field>
        <FieldLabel htmlFor="audience">Audience</FieldLabel>
        <Select items={audiences} value={audience} onValueChange={(value) => setAudience(String(value))} disabled={posted}>
          <SelectTrigger id="audience" className="h-9 w-full max-w-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {audiences.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field>
        <FieldLabel htmlFor="subject">Subject</FieldLabel>
        <Input
          id="subject"
          className="h-9"
          value={subject}
          disabled={posted}
          onChange={(event) => {
            setSubject(event.target.value)
            setEdited(true)
          }}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="message">Message</FieldLabel>
        <Textarea
          id="message"
          rows={6}
          value={message}
          disabled={posted}
          onChange={(event) => {
            setMessage(event.target.value)
            setEdited(true)
          }}
        />
      </Field>

      {linked && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Linked</span>
          <Link
            href={linked.href}
            className="flex items-center gap-3 rounded-lg border px-4 py-3 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ClipboardListIcon aria-hidden className="size-5 text-muted-foreground" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{linked.title}</span>
              <span className="text-sm text-muted-foreground">{linked.detail}</span>
            </span>
            <ArrowUpRightIcon aria-hidden className="size-4 text-muted-foreground" />
          </Link>
        </div>
      )}

      {posted ? (
        <div className="flex flex-col gap-3">
          <Notice live tone="success" title="Announcement posted">
            Learners see it in the course. Email isn’t connected in this demo.
          </Notice>
          <Link href={listHref} className={buttonVariants({ variant: 'outline', className: 'w-fit' })}>
            All announcements
          </Link>
        </div>
      ) : (
        <PageActions start={edited ? <span>Unsaved changes</span> : savedLabel && <SaveState>{savedLabel}</SaveState>}>
          <Button type="submit" size="lg" disabled={!ready}>
            Post announcement
          </Button>
        </PageActions>
      )}
    </form>
  )
}
