import Link from 'next/link'

import { cn } from '@/lib/utils'

/** Wordmark with the folded corner. Colors come from theme tokens. */
export function FolioMark({ className, href = '/' }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-start gap-0.5 font-heading text-xl font-semibold tracking-tight',
        className,
      )}
    >
      Folio
      <span
        aria-hidden
        className="mt-0.5 size-2 rounded-tr-[3px] bg-primary [clip-path:polygon(0_0,100%_0,100%_100%)]"
      />
    </Link>
  )
}
