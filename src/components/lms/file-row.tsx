import { FileTextIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

/** A file as a row: icon, name, optional detail, and actions on the right. */
export function FileRow({
  name,
  detail,
  actions,
  className,
}: {
  name: string
  detail?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn('flex items-center gap-3 rounded-lg border bg-muted/40 px-4 py-3', className)}
    >
      <FileTextIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{name}</span>
        {detail && <span className="truncate text-sm text-muted-foreground">{detail}</span>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}
