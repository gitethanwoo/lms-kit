import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import type { Person } from '@/lms/types'

/** Initials only: the demo has no profile photos. */
export function PersonAvatar({
  person,
  size = 'default',
  className,
}: {
  person: Pick<Person, 'initials' | 'name'>
  size?: 'sm' | 'default' | 'lg'
  className?: string
}) {
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback aria-hidden className="font-medium">
        {person.initials}
      </AvatarFallback>
    </Avatar>
  )
}

/** Avatar with the name beside it, for table cells and lists. */
export function PersonName({
  person,
  detail,
  size = 'default',
}: {
  person: Pick<Person, 'initials' | 'name'>
  detail?: React.ReactNode
  size?: 'sm' | 'default'
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <PersonAvatar person={person} size={size} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{person.name}</span>
        {detail && <span className="truncate text-sm text-muted-foreground">{detail}</span>}
      </span>
    </span>
  )
}
