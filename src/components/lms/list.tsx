import { cn } from '@/lib/utils'

/**
 * The one list style: rows divided by rules inside a rounded border. Rows pad
 * themselves (`px-4 py-3` is the default rhythm) so a row can be a link that
 * fills its whole width.
 */
export function List({
  as: Tag = 'ul',
  className,
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: 'ul' | 'ol' | 'dl' | 'div' }) {
  return (
    <Tag
      data-slot="list"
      className={cn('flex flex-col divide-y overflow-hidden rounded-lg border', className)}
      {...props}
    />
  )
}
