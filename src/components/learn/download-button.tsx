import { DownloadIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'

/**
 * Download control for a course file. Files have no storage URL yet (demo
 * data), so this renders the control only; it gets an href once media is in S3.
 */
export function DownloadButton({ fileName }: { fileName: string }) {
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={`Download ${fileName}`}>
      <DownloadIcon />
    </Button>
  )
}
