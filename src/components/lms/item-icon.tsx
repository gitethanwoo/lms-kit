import {
  BookOpenTextIcon,
  ClipboardListIcon,
  CirclePlayIcon,
  ListChecksIcon,
  type LucideProps,
} from 'lucide-react'

import type { ItemKind, LessonFormat } from '@/lms/types'

/** Icon for an outline item: video, reading, quiz or assignment. */
export function ItemIcon({
  kind,
  format,
  ...props
}: { kind: ItemKind; format?: LessonFormat } & LucideProps) {
  if (kind === 'quiz') return <ListChecksIcon aria-hidden {...props} />
  if (kind === 'assignment') return <ClipboardListIcon aria-hidden {...props} />
  if (format === 'video') return <CirclePlayIcon aria-hidden {...props} />
  return <BookOpenTextIcon aria-hidden {...props} />
}
