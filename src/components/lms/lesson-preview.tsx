import { PlayIcon } from 'lucide-react'

import { FileRow } from '@/components/lms/file-row'
import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { formatDuration, plural } from '@/lms/format'
import type { FileAsset, LessonBlock } from '@/lms/types'
import { cn } from '@/lib/utils'

/**
 * A still, read-only rendering of a lesson's blocks, laid out the way learners
 * see them. For previews of saved versions, where nothing should play.
 */
export function LessonPreview({
  title,
  intro,
  blocks,
  files,
  className,
}: {
  title: string
  intro?: string
  blocks: LessonBlock[]
  files: Record<string, FileAsset>
  className?: string
}) {
  return (
    <article className={cn('flex flex-col gap-6', className)}>
      <header className="flex flex-col gap-1.5">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
        {intro && <p className="text-muted-foreground">{intro}</p>}
      </header>
      {blocks.length === 0 && (
        <p className="text-sm text-muted-foreground">This version has no content.</p>
      )}
      {blocks.map((block) => {
        switch (block.type) {
          case 'text':
            return (
              <p key={block.id} className="max-w-prose leading-relaxed">
                {block.text}
              </p>
            )
          case 'video':
            return (
              <div key={block.id} className="relative">
                {block.poster ? (
                  <Photo
                    image={block.poster}
                    ratio="16/9"
                    sizes="(min-width: 1024px) 50vw, 100vw"
                  />
                ) : (
                  <PhotoPlaceholder ratio="16/9" label="Video" />
                )}
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-xs font-medium text-white tabular-nums">
                  <PlayIcon aria-hidden className="size-3 fill-current" />
                  {formatDuration(block.durationSeconds)}
                </span>
              </div>
            )
          case 'file': {
            const file = files[block.fileId]
            return (
              <FileRow
                key={block.id}
                name={file?.name ?? 'File'}
                detail={file?.pages ? plural(file.pages, 'page') : 'PDF'}
              />
            )
          }
        }
      })}
    </article>
  )
}
