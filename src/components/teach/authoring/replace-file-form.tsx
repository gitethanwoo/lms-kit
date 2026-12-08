'use client'

import { CheckIcon, FileTextIcon, TriangleAlertIcon, UploadIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { DocumentThumb } from '@/components/lms/document-thumb'
import { PageActions, Section } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { formatList, plural } from '@/lms/format'
import type { FileAsset } from '@/lms/types'

import { ChoiceCard } from './choice-card'

export type ReplaceState = 'choose' | 'interrupted' | 'uploaded'

/**
 * 06 · Replace media. The current file stays in place until the replacement
 * has uploaded, and replacing only changes the draft.
 */
export function ReplaceFileForm({
  state,
  current,
  replacement,
  lessonTitle,
  usages,
  lessonHref,
  retryHref,
}: {
  state: ReplaceState
  current: FileAsset
  /** The file being uploaded (interrupted and uploaded states). */
  replacement: FileAsset
  lessonTitle: string
  /** Titles of every lesson using the current file, this one first. */
  usages: string[]
  lessonHref: string
  retryHref: string
}) {
  const [scope, setScope] = React.useState('this')
  const [chosen, setChosen] = React.useState<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const others = usages.filter((title) => title !== lessonTitle)

  const uploaded = state === 'uploaded' || chosen !== null
  const replacementName = chosen ?? replacement.name

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Current file">
          <div className="flex items-start gap-4 rounded-lg border p-4">
            <DocumentThumb file={current} className="w-24 shrink-0" />
            <div className="flex min-w-0 flex-col gap-1">
              <span className="truncate font-medium">{current.name}</span>
              <span className="text-sm text-muted-foreground">
                {plural(current.pages, 'page')} · in use
              </span>
            </div>
          </div>
        </Section>

        <Section title="Replacement">
          {state === 'choose' && !chosen ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-8 text-center">
              <UploadIcon aria-hidden className="size-5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">PDF, up to 20 MB</p>
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf"
                className="sr-only"
                aria-label="Choose a replacement file"
                onChange={(event) => setChosen(event.target.files?.[0]?.name ?? null)}
              />
              <Button variant="outline" onClick={() => inputRef.current?.click()}>
                Choose a file
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-lg border p-4">
              <div className="flex items-center gap-3">
                <FileTextIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium">{replacementName}</span>
              </div>
              {state === 'interrupted' && !chosen ? (
                <div role="status" className="flex items-start gap-2 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
                  <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span className="flex flex-col">
                    <span className="font-medium">Upload interrupted</span>
                    <span className="text-muted-foreground">Your current file is still available.</span>
                  </span>
                </div>
              ) : (
                <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckIcon aria-hidden className="size-4" />
                  Uploaded. Not in use until you replace it.
                </p>
              )}
            </div>
          )}
        </Section>
      </div>

      <FieldSet>
        <FieldLegend variant="label">Replace in</FieldLegend>
        <RadioGroup value={scope} onValueChange={(value) => setScope(String(value))} className="max-w-2xl gap-3">
          <ChoiceCard value="this" title={`${lessonTitle} only`} />
          {others.length > 0 && (
            <ChoiceCard
              value="all"
              title={usages.length === 2 ? 'Both lessons using this file' : `All ${plural(usages.length, 'lesson')} using this file`}
              description={`Also changes ${formatList(others)}.`}
            />
          )}
        </RadioGroup>
      </FieldSet>

      <PageActions
        start={
          state === 'interrupted' && !chosen
            ? 'Retry saves the replacement to your draft.'
            : 'Learners keep the current file until you publish.'
        }
      >
        <Link href={lessonHref} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
          Cancel
        </Link>
        {state === 'interrupted' && !chosen ? (
          <Link href={retryHref} className={buttonVariants({ size: 'lg' })}>
            Retry upload
          </Link>
        ) : (
          <Link
            href={lessonHref}
            aria-disabled={!uploaded}
            tabIndex={uploaded ? undefined : -1}
            className={buttonVariants({
              size: 'lg',
              className: !uploaded ? 'pointer-events-none opacity-50' : undefined,
            })}
          >
            Replace in draft
          </Link>
        )}
      </PageActions>
    </div>
  )
}
