import Link from 'next/link'

import { cn } from '@/lib/utils'

/**
 * Tabs that are links (the selection lives in the URL), styled to match the
 * line variant of `Tabs`.
 */
export function LinkTabs({
  items,
  label,
  className,
}: {
  items: { label: string; href: string; active: boolean; count?: number }[]
  label: string
  className?: string
}) {
  return (
    <nav aria-label={label} className={cn('flex gap-6 border-b', className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? 'page' : undefined}
          className={cn(
            'relative -mb-px inline-flex items-center gap-2 border-b-2 border-transparent pb-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
            item.active && 'border-primary text-foreground',
          )}
        >
          {item.label}
          {item.count !== undefined && (
            <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
              {item.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}
