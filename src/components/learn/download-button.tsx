import { DownloadIcon } from 'lucide-react'

import Link from 'next/link'

import { buttonVariants } from '@/components/ui/button'
import type { FileAsset } from '@/lms/types'

/**
 * Download link for a course file. The file's URL is Payload's, which checks
 * with the learner's session that they may open it.
 */
export function DownloadButton({ file }: { file: Pick<FileAsset, 'name' | 'url'> }) {
  return (
    <Link
      prefetch={false}
      href={file.url}
      download={file.name}
      aria-label={`Download ${file.name}`}
      className={buttonVariants({ variant: 'ghost', size: 'icon' })}
    >
      <DownloadIcon />
    </Link>
  )
}
