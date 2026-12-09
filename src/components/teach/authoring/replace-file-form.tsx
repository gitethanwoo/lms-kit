'use client'

import { CheckIcon, FileTextIcon, TriangleAlertIcon, UploadIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'

import { DocumentThumb } from '@/components/lms/document-thumb'
import { Notice } from '@/components/lms/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import { formatList, plural } from '@/lms/format'
import type { FileAsset } from '@/lms/types'

import { replaceFileAction } from './actions'
import { ChoiceCard } from './choice-card'

type Phase = 'ready' | 'uploading' | 'interrupted'

/**
 * 06 · Replace media. The current file stays in place until the replacement
 * has uploaded, and replacing only changes the draft. An upload that drops
 * (the connection, not a refusal) shows as interrupted and can be retried.
 */
export function ReplaceFileForm({
  courseSlug,
  lessonSlug,
  interrupted,
  current,
  pending,
  lessonTitle,
  otherLessons,
  lessonHref,
  canEdit,
}: {
  courseSlug: string
  lessonSlug: string
  /** Open on an upload that didn't finish (the file has to be chosen again). */
  interrupted: boolean
  current: FileAsset
  /** The file the draft already uses in its place, if any. */
  pending?: FileAsset
  lessonTitle: string
  /** Other lessons the viewer may edit that use the current file. */
  otherLessons: string[]
  lessonHref: string
  canEdit: boolean
}) {
  const router = useRouter()
  const [scope, setScope] = React.useState('this')
  const [chosen, setChosen] = React.useState<File | null>(null)
  const [phase, setPhase] = React.useState<Phase>(interrupted ? 'interrupted' : 'ready')
  const [error, setError] = React.useState<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const usages = [lessonTitle, ...otherLessons]

  async function upload(file: File) {
    setPhase('uploading')
    setError(null)
    const form = new FormData()
    form.set('course', courseSlug)
    form.set('lesson', lessonSlug)
    form.set('fileId', current.id)
    form.set('scope', scope)
    form.set('file', file)
    try {
      const result = await replaceFileAction(form)
      if (result.next) {
        router.push(result.next)
        return
      }
      setError(result.error ?? 'That didn’t save. Try again.')
      setPhase('ready')
    } catch {
      setPhase('interrupted')
    }
  }

  function choose(file: File | undefined) {
    if (!file) return
    setChosen(file)
    setError(null)
    // Choosing again after an interruption is the retry.
    if (phase === 'interrupted') void upload(file)
  }

  const showInterrupted = phase === 'interrupted'
  const replacementName = chosen?.name ?? pending?.name ?? 'Upload that didn’t finish'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Current file</span>
        <div className="flex items-center gap-3 rounded-lg border p-3">
          <DocumentThumb file={current} className="w-8 shrink-0" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{current.name}</span>
            <span className="text-xs text-muted-foreground">
              {current.pages ? `${plural(current.pages, 'page')} · ` : ''}what learners see now
            </span>
          </div>
        </div>
        {pending && !showInterrupted && (
          <p className="text-xs text-muted-foreground">
            Your draft already swaps it for {pending.name}. Replacing again swaps that out.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Replacement</span>
        <Input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="sr-only w-px"
          aria-label="Choose a replacement file"
          onChange={(event) => {
            choose(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        {!chosen && !showInterrupted ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center">
            <UploadIcon aria-hidden className="size-5 text-muted-foreground" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canEdit}
              onClick={() => inputRef.current?.click()}
            >
              Choose a file
            </Button>
            <p className="text-xs text-muted-foreground">PDF, up to 20 MB</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <FileTextIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate font-medium">{replacementName}</span>
              {chosen && phase === 'ready' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => inputRef.current?.click()}
                >
                  Change
                </Button>
              )}
            </div>
            {showInterrupted ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground"
              >
                <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span className="flex flex-col">
                  <span className="font-medium">Upload interrupted</span>
                  <span className="text-muted-foreground">
                    {chosen
                      ? 'Your current file is still in place. Retry sends the same file again.'
                      : 'Your current file is still in place. Choose the file again to retry.'}
                  </span>
                </span>
              </div>
            ) : phase === 'uploading' ? (
              <p role="status" className="text-xs text-muted-foreground">
                Uploading…
              </p>
            ) : (
              <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckIcon aria-hidden className="size-3.5" />
                Uploaded. Not in use until you replace it.
              </p>
            )}
          </div>
        )}
      </div>

      {otherLessons.length > 0 && (
        <FieldSet>
          <FieldLegend variant="label">Replace in</FieldLegend>
          <RadioGroup
            value={scope}
            onValueChange={(value) => setScope(String(value))}
            className="gap-2"
          >
            <ChoiceCard value="this" title={`${lessonTitle} only`} />
            <ChoiceCard
              value="all"
              title={
                usages.length === 2
                  ? 'Both lessons using this file'
                  : `All ${plural(usages.length, 'lesson')} using this file`
              }
              description={`Also changes the draft of ${formatList(otherLessons)}.`}
            />
          </RadioGroup>
        </FieldSet>
      )}

      {error && <Notice tone="warning" live title={error} />}

      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
        <p className="flex-1 text-xs text-muted-foreground">
          Saves to your draft. Learners keep the current file until you publish.
        </p>
        <div className="flex justify-end gap-2">
          <Link href={lessonHref} scroll={false} className={buttonVariants({ variant: 'outline' })}>
            Cancel
          </Link>
          {canEdit &&
            (showInterrupted ? (
              <Button
                type="button"
                onClick={() => (chosen ? void upload(chosen) : inputRef.current?.click())}
              >
                Retry upload
              </Button>
            ) : (
              <Button
                type="button"
                disabled={!chosen || phase === 'uploading'}
                onClick={() => chosen && void upload(chosen)}
              >
                {phase === 'uploading' ? 'Replacing…' : 'Replace'}
              </Button>
            ))}
        </div>
      </div>
    </div>
  )
}
