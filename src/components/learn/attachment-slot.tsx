'use client'

import Image from 'next/image'
import * as React from 'react'

import { Photo } from '@/components/lms/photo'
import { Button } from '@/components/ui/button'
import type { SubmissionFile } from '@/lms/types'

/**
 * A submission photograph with a file picker. Choosing a file previews it
 * locally; uploading isn't wired yet, so nothing leaves the browser.
 */
export function AttachmentSlot({
  file,
  caption,
  chooseLabel = 'Replace file',
  sizes = '(min-width: 1024px) 55vw, 100vw',
}: {
  file?: SubmissionFile
  caption?: React.ReactNode
  chooseLabel?: string
  sizes?: string
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [local, setLocal] = React.useState<{ name: string; url: string } | null>(null)

  React.useEffect(
    () => () => {
      if (local) URL.revokeObjectURL(local.url)
    },
    [local],
  )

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
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex aspect-[3/2] items-center justify-center rounded-lg border border-dashed bg-muted text-sm text-muted-foreground hover:bg-muted/70"
        >
          Choose a JPG or PNG
        </button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          {name && <span className="truncate font-medium">{name}</span>}
          {local ? (
            <span className="text-sm text-muted-foreground">Selected on this device</span>
          ) : (
            caption && <span className="text-sm text-muted-foreground">{caption}</span>
          )}
        </div>
        <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
          {file || local ? chooseLabel : 'Choose file'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const chosen = event.target.files?.[0]
            if (chosen) setLocal({ name: chosen.name, url: URL.createObjectURL(chosen) })
          }}
        />
      </div>
    </div>
  )
}
