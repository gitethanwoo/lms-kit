'use client'

import { ArrowUpRightIcon, ClipboardListIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { SaveState } from '@/components/lms/status-badge'
import { PageActions } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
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
 * Compose an announcement to everyone enrolled: save it as a draft, or post
 * it. Posting emails it to everyone enrolled; drafts aren't sent.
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
}) {
  const [state, formAction, pending] = React.useActionState(saveAnnouncementAction, undefined)
  const [audience, setAudience] = React.useState(audiences[0]?.value ?? '')
  const [subject, setSubject] = React.useState(initialSubject)
  const [message, setMessage] = React.useState(initialMessage)
  const [edited, setEdited] = React.useState(false)
  const [intent, setIntent] = React.useState<'draft' | 'post' | null>(null)
  const ready = subject.trim() && message.trim()

  return (
    <form action={formAction} className="flex max-w-3xl flex-col gap-6">
      <input type="hidden" name="courseSlug" value={courseSlug} />
      {announcementId && <input type="hidden" name="announcementId" value={announcementId} />}
      <Field>
        <FieldLabel htmlFor="audience">Audience</FieldLabel>
        <Select
          items={audiences}
          value={audience}
          onValueChange={(value) => setAudience(String(value))}
          disabled={pending}
        >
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
        <FieldDescription>
          Posting emails it to every enrolled learner. Drafts aren’t sent.
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor="subject">Subject</FieldLabel>
        <Input
          id="subject"
          name="subject"
          className="h-9"
          maxLength={150}
          value={subject}
          disabled={pending}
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
          name="message"
          rows={6}
          maxLength={5000}
          value={message}
          disabled={pending}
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

      {state?.error && <Notice live tone="warning" title={state.error} />}
      {justSaved && !edited && !state && <Notice live tone="success" title="Draft saved" />}

      <PageActions
        start={
          edited ? (
            <span>Unsaved changes</span>
          ) : (
            savedLabel && <SaveState>{savedLabel}</SaveState>
          )
        }
      >
        <Link href={listHref} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
          All announcements
        </Link>
        <Button
          type="submit"
          name="intent"
          value="draft"
          variant="outline"
          size="lg"
          disabled={pending || !subject.trim()}
          onClick={() => setIntent('draft')}
        >
          {pending && intent === 'draft' ? 'Saving…' : 'Save draft'}
        </Button>
        <Button
          type="submit"
          name="intent"
          value="post"
          size="lg"
          disabled={pending || !ready}
          onClick={() => setIntent('post')}
        >
          {pending && intent === 'post' ? 'Posting…' : 'Post announcement'}
        </Button>
      </PageActions>
    </form>
  )
}
