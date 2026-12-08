'use client'

import { CalendarClockIcon, MoreHorizontalIcon, UserRoundIcon } from 'lucide-react'
import Link from 'next/link'

import { buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function RosterRowActions({
  learnerName,
  recordHref,
  extensionHref,
}: {
  learnerName: string
  recordHref: string
  extensionHref: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${learnerName}`}
        className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem render={<Link href={recordHref} />}>
          <UserRoundIcon />
          View learner record
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href={extensionHref} />}>
          <CalendarClockIcon />
          Grant extension
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
