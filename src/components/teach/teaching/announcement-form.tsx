'use client'

import { ArrowUpRightIcon, ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { Flash } from '@/components/lms/flash'
import { Notice } from '@/components/lms/notice'
import { SaveState } from '@/components/lms/status-badge'
import { PageActions } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

import { saveAnnouncementAction } from './actions'

/**
 * Compose an announcement in one card, like an email: audience, subject,
 * message. Save it as a draft, or post it, which emails everyone enrolled.
 */
export function AnnouncementForm({
  courseSlug,
  announcementId,
  audiences,
  initialSubject,
  initialMessage,
  savedLabel,
  justSaved,
  linked,
  listHref,
  reach,
}: {
  courseSlug: string
  /** The draft being edited, if any. */
  announcementId?: string
  audiences: { value: string; label: string }[]
  initialSubject: string
  initialMessage: string
  savedLabel?: string
  justSaved?: boolean
  linked?: { title: string; detail: string; href: string }
  listHref: string
  /** Who gets an email when it's posted, e.g. "Emails 3 learners". */
  reach: string
}) {
  const [state, formAction, pending] = React.useActionState(saveAnnouncementAction, undefined)
  const [audience, setAudience] = React.useState(audiences[0]?.value ?? '')
  const [subject, setSubject] = React.useState(initialSubject)
  const [message, setMessage] = React.useState(initialMessage)
  const [edited, setEdited] = React.useState(false)
  const [intent, setIntent] = React.useState<'draft' | 'post' | null>(null)
  const ready = subject.trim() && message.trim()

  return (
    <form
      action={formAction}
      className="flex max-w-3xl flex-col rounded-xl border bg-card has-[:focus-visible]:border-ring/60"
    >
      <Input type="hidden" name="courseSlug" value={courseSlug} />
      {announcementId && <Input type="hidden" name="announcementId" value={announcementId} />}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 text-sm">
        <span className="text-muted-foreground">To</span>
        <Select
          items={audiences}
          value={audience}
          onValueChange={(value) => setAudience(String(value))}
          disabled={pending}
        >
          <SelectTrigger
            aria-label="Audience"
            className="h-8 border-none px-1.5 font-medium shadow-none hover:bg-muted"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {audiences.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto text-muted-foreground">{reach}</span>
      </div>

      <Input
        name="subject"
        aria-label="Subject"
        placeholder="Subject"
        className="h-auto rounded-none border-none px-4 pt-4 pb-1 text-lg font-semibold shadow-none focus-visible:ring-0 md:text-lg dark:bg-transparent"
        maxLength={150}
        value={subject}
        disabled={pending}
        onChange={(event) => {
          setSubject(event.target.value)
          setEdited(true)
        }}
      />
      <Textarea
        name="message"
        aria-label="Message"
        placeholder="Write your message"
        className="min-h-48 resize-none rounded-none border-none px-4 py-2 text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
        maxLength={5000}
        value={message}
        disabled={pending}
        onChange={(event) => {
          setMessage(event.target.value)
          setEdited(true)
        }}
      />

      {linked && (
        <div className="px-4 pb-4">
          <Link
            href={linked.href}
            className="flex max-w-sm items-center gap-3 rounded-lg border px-3 py-2 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ClipboardListIcon aria-hidden className="size-5 text-muted-foreground" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{linked.title}</span>
              <span className="truncate text-xs text-muted-foreground">{linked.detail}</span>
            </span>
            <ArrowUpRightIcon aria-hidden className="size-4 text-muted-foreground" />
          </Link>
        </div>
      )}

      {state?.error && <Notice live tone="warning" title={state.error} className="mx-4 mb-4" />}
      {justSaved && !edited && !state && <Flash title="Draft saved" />}

      <PageActions
        className="border-t px-4 py-3"
        start={
          edited ? <span>Unsaved changes</span> : savedLabel && <SaveState>{savedLabel}</SaveState>
        }
      >
        <Link href={listHref} className={buttonVariants({ variant: 'ghost' })}>
          Cancel
        </Link>
        <Button
          type="submit"
          name="intent"
          value="draft"
          variant="outline"
          disabled={pending || !subject.trim()}
          onClick={() => setIntent('draft')}
        >
          {pending && intent === 'draft' ? 'Saving…' : 'Save draft'}
        </Button>
        <Button
          type="submit"
          name="intent"
          value="post"
          disabled={pending || !ready}
          onClick={() => setIntent('post')}
        >
          {pending && intent === 'post' ? 'Posting…' : 'Post'}
        </Button>
      </PageActions>
    </form>
  )
}
