import {
  ArchiveIcon,
  CheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  ClockIcon,
  PencilLineIcon,
  RotateCcwIcon,
  type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { submissionStatusLabels } from '@/lms/format'
import type { PublishState, SubmissionStatus } from '@/lms/types'
import { cn } from '@/lib/utils'

/**
 * States always read as words, with an icon; color is never the only signal.
 * Tones map to theme tokens so a theme can restyle them in one place.
 */
type Tone = 'neutral' | 'progress' | 'attention' | 'done'

const toneClass: Record<Tone, string> = {
  neutral: 'border-border text-muted-foreground',
  progress: 'border-transparent bg-secondary text-secondary-foreground',
  attention: 'border-transparent bg-accent text-accent-foreground',
  done: 'border-transparent bg-primary text-primary-foreground',
}

export function StateBadge({
  tone = 'neutral',
  icon: Icon,
  children,
  className,
}: {
  tone?: Tone
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}) {
  return (
    <Badge variant="outline" className={cn(toneClass[tone], className)}>
      {Icon && <Icon data-icon="inline-start" aria-hidden />}
      {children}
    </Badge>
  )
}

const submission: Record<SubmissionStatus, { tone: Tone; icon: LucideIcon }> = {
  'not-started': { tone: 'neutral', icon: CircleDashedIcon },
  draft: { tone: 'neutral', icon: PencilLineIcon },
  submitted: { tone: 'progress', icon: ClockIcon },
  'revision-requested': { tone: 'attention', icon: RotateCcwIcon },
  resubmitted: { tone: 'progress', icon: ClockIcon },
  graded: { tone: 'done', icon: CheckIcon },
  missing: { tone: 'neutral', icon: CircleDashedIcon },
}

export function SubmissionStatusBadge({
  status,
  className,
}: {
  status: SubmissionStatus
  className?: string
}) {
  const { tone, icon } = submission[status]
  return (
    <StateBadge tone={tone} icon={icon} className={className}>
      {submissionStatusLabels[status]}
    </StateBadge>
  )
}

const publish: Record<PublishState, { tone: Tone; icon: LucideIcon; label: string }> = {
  draft: { tone: 'neutral', icon: PencilLineIcon, label: 'Draft' },
  published: { tone: 'progress', icon: CircleDotIcon, label: 'Published' },
  archived: { tone: 'neutral', icon: ArchiveIcon, label: 'Archived' },
}

export function PublishStateBadge({
  state,
  hasDraft,
  className,
}: {
  state: PublishState
  hasDraft?: boolean
  className?: string
}) {
  const { tone, icon, label } = publish[state]
  return (
    <StateBadge tone={tone} icon={icon} className={className}>
      {state === 'published' && hasDraft ? 'Published · draft changes' : label}
    </StateBadge>
  )
}

/** Quiet inline save state next to a title: "Draft saved". */
export function SaveState({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 text-sm text-muted-foreground', className)}
    >
      <CheckIcon aria-hidden className="size-3.5" />
      {children}
    </span>
  )
}
