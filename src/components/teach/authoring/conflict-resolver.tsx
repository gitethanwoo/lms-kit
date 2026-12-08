'use client'

import Link from 'next/link'
import * as React from 'react'

import { PageActions } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'

/** 31 · Resolve overlapping edits by writing one paragraph from both versions. */
export function ConflictResolver({
  yours,
  theirs,
  otherFirstName,
  suggested,
  lessonHref,
}: {
  yours: string
  theirs: string
  otherFirstName: string
  suggested: string
  lessonHref: string
}) {
  const [resolved, setResolved] = React.useState(suggested)

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 md:grid-cols-2">
        <Version heading="Your draft" text={yours} onUse={() => setResolved(yours)} useLabel="Use your draft" />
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
          value={resolved}
          rows={3}
          onChange={(event) => setResolved(event.target.value)}
          className="text-base"
        />
        <FieldDescription>This replaces both versions in the draft. Learners see it after you publish.</FieldDescription>
      </Field>
      <PageActions>
        <Link href={lessonHref} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
          Cancel
        </Link>
        <Link
          href={lessonHref}
          aria-disabled={!resolved.trim()}
          className={buttonVariants({ size: 'lg', className: !resolved.trim() ? 'pointer-events-none opacity-50' : undefined })}
        >
          Save resolved draft
        </Link>
      </PageActions>
    </div>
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
      <Button variant="outline" size="sm" className="w-fit" onClick={onUse}>
        {useLabel}
      </Button>
    </section>
  )
}
