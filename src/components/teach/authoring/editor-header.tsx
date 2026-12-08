import { EyeIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { PageTitle } from '@/components/shell/page'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * The one header every editor uses: the thing being edited as the title, its
 * state beside it, tabs underneath, and on the right Preview, then the save
 * actions with the main one last.
 */
export function EditorHeader({
  title,
  state,
  meta,
  tabs,
  previewHref,
  actions,
  className,
}: {
  title: React.ReactNode
  /** A status badge: Draft, Published, Archived. */
  state?: React.ReactNode
  /** One quiet line under the title, such as when the draft was saved. */
  meta?: React.ReactNode
  tabs?: React.ReactNode
  previewHref?: string
  /** Save draft, then the main action. */
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div data-slot="editor-header" className={cn('flex flex-col gap-5', className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <PageTitle>{title}</PageTitle>
            {state}
          </div>
          {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
        </div>
        {(previewHref || actions) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {previewHref && (
              <Link href={previewHref} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
                <EyeIcon data-icon="inline-start" />
                Preview
              </Link>
            )}
            {actions}
          </div>
        )}
      </div>
      {tabs}
    </div>
  )
}
