import {
  CheckCircle2Icon,
  InfoIcon,
  TriangleAlertIcon,
  WifiOffIcon,
  type LucideIcon,
} from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * A one-line status message inside the page: "Invitation accepted",
 * "Connection restored", "Upload interrupted". Not a modal, never a red slab.
 */
const tones = {
  info: { icon: InfoIcon, className: 'bg-muted/60 text-foreground' },
  success: { icon: CheckCircle2Icon, className: 'bg-secondary text-secondary-foreground' },
  warning: { icon: TriangleAlertIcon, className: 'bg-accent text-accent-foreground' },
  offline: { icon: WifiOffIcon, className: 'bg-accent text-accent-foreground' },
} satisfies Record<string, { icon: LucideIcon; className: string }>

export function Notice({
  tone = 'info',
  title,
  children,
  action,
  className,
  live = false,
}: {
  tone?: keyof typeof tones
  title: React.ReactNode
  children?: React.ReactNode
  action?: React.ReactNode
  className?: string
  /** Announce to screen readers when it appears. */
  live?: boolean
}) {
  const { icon: Icon, className: toneClass } = tones[tone]
  return (
    <div
      role={live ? 'status' : undefined}
      className={cn('flex items-start gap-3 rounded-lg px-4 py-3 text-sm', toneClass, className)}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">{title}</span>
        {children && <span className="text-muted-foreground">{children}</span>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
