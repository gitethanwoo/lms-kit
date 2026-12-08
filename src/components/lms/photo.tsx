import Image from 'next/image'

import type { ImageAsset } from '@/lms/types'
import { cn } from '@/lib/utils'

/** Files only some people may open, which the image optimizer can't fetch for them. */
export function isPrivate(src: string) {
  return src.startsWith('/api/submission-files/') || src.startsWith('/api/documents/')
}

/**
 * A photograph in a fixed-ratio frame. `fit="contain"` letterboxes the whole
 * image, as grading and submission views require; `cover` crops for thumbnails.
 */
export function Photo({
  image,
  ratio = '3/2',
  fit = 'cover',
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority,
  className,
}: {
  image: ImageAsset
  ratio?: '3/2' | '16/9' | '4/3' | '21/9' | '1/1'
  fit?: 'cover' | 'contain'
  sizes?: string
  priority?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg',
        fit === 'contain' ? 'bg-foreground/90' : 'bg-muted',
        {
          '3/2': 'aspect-[3/2]',
          '16/9': 'aspect-video',
          '4/3': 'aspect-[4/3]',
          '21/9': 'aspect-[21/9]',
          '1/1': 'aspect-square',
        }[ratio],
        className,
      )}
    >
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes={sizes}
        priority={priority}
        // Handed-in work is private: the browser fetches it with the viewer's session.
        unoptimized={isPrivate(image.src)}
        className={fit === 'contain' ? 'object-contain' : 'object-cover'}
      />
    </div>
  )
}

/** Placeholder for a missing picture: a course without cover art, a video without a poster. */
export function PhotoPlaceholder({
  ratio = '3/2',
  label,
  className,
}: {
  ratio?: '3/2' | '16/9'
  label: string
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        'flex items-center justify-center rounded-lg border border-dashed bg-muted text-sm text-muted-foreground',
        ratio === '3/2' ? 'aspect-[3/2]' : 'aspect-video',
        className,
      )}
    >
      {label}
    </div>
  )
}
