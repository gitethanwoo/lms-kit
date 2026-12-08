'use client'

import Link from 'next/link'
import * as React from 'react'

import { PageActions } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { resolveConflictAction } from './actions'

/** 31 · Resolve overlapping edits by writing one paragraph from both versions. */
export function ConflictResolver({
  courseSlug,
  lessonSlug,
  theirVersionId,
  yours,
  theirs,
  otherFirstName,
  suggested,
  lessonHref,
}: {
  courseSlug: string
  lessonSlug: string
  /** The save being resolved; saving fails if the lesson changed again since. */
  theirVersionId: string
  yours: string
  theirs: string
  otherFirstName: string
  suggested?: string
  lessonHref: string
}) {
  const [resolved, setResolved] = React.useState(suggested ?? yours)
  const [state, action, pending] = React.useActionState(resolveConflictAction, idle)

  return (
    <form action={action} className="flex flex-col gap-8">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="lesson" value={lessonSlug} />
      <Input type="hidden" name="theirVersion" value={theirVersionId} />
      <div className="grid gap-4 md:grid-cols-2">
        <Version
          heading="Your draft"
          text={yours}
          onUse={() => setResolved(yours)}
          useLabel="Use your draft"
        />
        <Version
          heading={`${otherFirstName}’s saved version`}
          text={theirs}
          onUse={() => setResolved(theirs)}
          useLabel={`Use ${otherFirstName}’s version`}
        />
      </div>
      <Field>
        <FieldLabel htmlFor="resolved-paragraph">Resolved paragraph</FieldLabel>
        <Textarea
          id="resolved-paragraph"
          name="text"
          value={resolved}
          rows={3}
          required
          onChange={(event) => setResolved(event.target.value)}
          className="text-base"
        />
        <FieldDescription>
          This replaces both versions in the draft. Learners see it after the lesson is published.
        </FieldDescription>
      </Field>
      <ActionMessage state={state} />
      <PageActions>
        <Link href={lessonHref} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
          Cancel
        </Link>
        <Button type="submit" size="lg" disabled={pending || !resolved.trim()}>
          {pending ? 'Saving…' : 'Save resolved draft'}
        </Button>
      </PageActions>
    </form>
  )
}

function Version({
  heading,
  text,
  onUse,
  useLabel,
}: {
  heading: string
  text: string
  onUse: () => void
  useLabel: string
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border p-4">
      <h2 className="text-sm font-medium text-muted-foreground">{heading}</h2>
      <p className="flex-1 text-base">{text}</p>
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={onUse}>
        {useLabel}
      </Button>
    </section>
  )
}
