import Image from 'next/image'

import { images } from '@/lms/demo/data'
import type { FileAsset } from '@/lms/types'
import { cn } from '@/lib/utils'

/**
 * Stand-in first page for a worksheet PDF. Until real page previews are
 * rendered, v1 and v2 differ visibly so a reviewer can tell them apart.
 */
export function DocumentThumb({ file, className }: { file: FileAsset; className?: string }) {
  const wide = file.variant === 'v2'
  return (
    <div
      role="img"
      aria-label={`First page of ${file.name}`}
      className={cn(
        'flex aspect-[3/4] w-full flex-col gap-2 rounded-md border bg-card p-3 shadow-xs',
        className,
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden rounded-sm bg-muted',
          wide ? 'aspect-[2/1] w-full' : 'aspect-[4/3] w-3/5',
        )}
      >
        <Image src={images.courseCover.src} alt="" fill sizes="160px" className="object-cover" />
      </div>
      <div className="flex flex-1 flex-col justify-start gap-1.5 pt-1">
        {Array.from({ length: wide ? 5 : 7 }, (_, index) => (
          <div key={index} className="h-px w-full bg-border" />
        ))}
      </div>
    </div>
  )
}
