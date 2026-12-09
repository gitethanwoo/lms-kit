'use client'

import Image from 'next/image'
import * as React from 'react'

import { Photo } from '@/components/lms/photo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { SubmissionFile } from '@/lms/types'

export const photoAccept = 'image/jpeg,image/png,image/webp,image/heic'

/**
 * A submission photograph with a file picker: the saved file, or a photograph
 * just chosen on this device (`local`), or an empty slot.
 */
export function AttachmentSlot({
  file,
  local,
  onChoose,
  caption,
  chooseLabel = 'Replace file',
  disabled,
  sizes = '(min-width: 1024px) 55vw, 100vw',
}: {
  file?: SubmissionFile
  local?: { name: string; url: string }
  onChoose: (file: File) => void
  caption?: React.ReactNode
  chooseLabel?: string
  disabled?: boolean
  sizes?: string
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const name = local?.name ?? file?.name

  return (
    <div className="flex flex-col gap-3">
      {local ? (
        <div className="relative aspect-[3/2] overflow-hidden rounded-lg bg-foreground/90">
          <Image
            src={local.url}
            alt={`Preview of ${local.name}`}
            fill
            unoptimized
            className="object-contain"
          />
        </div>
      ) : file ? (
        <Photo image={file.image} fit="contain" sizes={sizes} />
      ) : (
        <Button
          variant="ghost"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="aspect-[3/2] h-auto w-full border-dashed border-border bg-muted font-normal text-muted-foreground hover:bg-muted/70"
        >
          Choose a photograph (JPG, PNG, WebP or HEIC)
        </Button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          {name && <span className="truncate font-medium">{name}</span>}
          {caption && <span className="text-sm text-muted-foreground">{caption}</span>}
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {file || local ? chooseLabel : 'Choose file'}
        </Button>
        <Input
          ref={inputRef}
          type="file"
          accept={photoAccept}
          className="sr-only w-px"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const chosen = event.target.files?.[0]
            event.target.value = ''
            if (chosen) onChoose(chosen)
          }}
        />
      </div>
    </div>
  )
}
