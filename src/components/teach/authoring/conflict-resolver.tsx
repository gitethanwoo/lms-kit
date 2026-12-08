'use client'

import Link from 'next/link'
import * as React from 'react'

import { DiffText } from '@/components/lms/diff-text'
import { Button, buttonVariants } from '@/components/ui/button'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { diffWords, sideOf } from '@/lms/word-diff'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { resolveConflictAction } from './actions'
import { ChoiceCard } from './choice-card'

type Choice = 'yours' | 'theirs' | 'suggested' | 'own'

/**
 * 31 · Resolve overlapping edits: each version is an option with the words
 * that differ marked; or write one paragraph from both.
 */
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
  const [choice, setChoice] = React.useState<Choice>('theirs')
  const [own, setOwn] = React.useState(suggested ?? yours)
  const [state, action, pending] = React.useActionState(resolveConflictAction, idle)
  const parts = diffWords(theirs, yours)
  const text = { yours, theirs, suggested: suggested ?? '', own }[choice]

  return (
    <form action={action} className="flex flex-col gap-5">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="lesson" value={lessonSlug} />
      <Input type="hidden" name="theirVersion" value={theirVersionId} />
      {choice !== 'own' && <Input type="hidden" name="text" value={text} />}

      <FieldSet>
        <FieldLegend className="sr-only">Keep which wording</FieldLegend>
        <RadioGroup
          value={choice}
          onValueChange={(value) => setChoice(value as Choice)}
          className="gap-2"
        >
          <ChoiceCard value="theirs" title={`${otherFirstName}’s version`}>
            <DiffText marks parts={sideOf(parts, 'before')} className="text-foreground" />
          </ChoiceCard>
          <ChoiceCard value="yours" title="Your version">
            <DiffText marks parts={sideOf(parts, 'after')} className="text-foreground" />
          </ChoiceCard>
          {suggested && (
            <ChoiceCard value="suggested" title="Both, combined">
              <p className="leading-relaxed text-foreground">{suggested}</p>
            </ChoiceCard>
          )}
          <ChoiceCard value="own" title="Write a combined version">
            {choice === 'own' && (
              <Textarea
                aria-label="Combined paragraph"
                name="text"
                value={own}
                rows={3}
                required
                autoFocus
                onChange={(event) => setOwn(event.target.value)}
                className="mt-1 bg-background text-base"
              />
            )}
          </ChoiceCard>
        </RadioGroup>
      </FieldSet>

      <ActionMessage state={state} />
      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
        <p className="flex-1 text-xs text-muted-foreground">
          Saves to the draft. Learners see it after the lesson is published.
        </p>
        <div className="flex justify-end gap-2">
          <Link href={lessonHref} scroll={false} className={buttonVariants({ variant: 'outline' })}>
            Cancel
          </Link>
          <Button type="submit" disabled={pending || !text.trim()}>
            {pending ? 'Saving…' : 'Keep this version'}
          </Button>
        </div>
      </div>
    </form>
  )
}
