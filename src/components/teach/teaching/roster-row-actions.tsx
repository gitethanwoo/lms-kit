'use client'

import { CalendarClockIcon, MoreHorizontalIcon, UserRoundIcon, UserRoundXIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { removeLearnerAction } from './actions'
import { ConfirmDialog } from './confirm-dialog'

export function RosterRowActions({
  courseSlug,
  courseTitle,
  enrollmentId,
  learnerName,
  invited,
  recordHref,
  extensionHref,
}: {
  courseSlug: string
  courseTitle: string
  enrollmentId: string
  learnerName: string
  invited: boolean
  /** Empty for an invitation by email: there is no record yet. */
  recordHref?: string
  extensionHref?: string
}) {
  const [confirming, setConfirming] = React.useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${learnerName}`}
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {recordHref && (
            <DropdownMenuItem render={<Link href={recordHref} />}>
              <UserRoundIcon />
              View learner record
            </DropdownMenuItem>
          )}
          {extensionHref && (
            <DropdownMenuItem render={<Link href={extensionHref} />}>
              <CalendarClockIcon />
              Grant extension
            </DropdownMenuItem>
          )}
          {(recordHref || extensionHref) && <DropdownMenuSeparator />}
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
            <UserRoundXIcon />
            {invited ? 'Cancel invitation' : 'Remove from course'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={invited ? `Cancel ${learnerName}’s invitation?` : `Remove ${learnerName}?`}
        description={
          invited
            ? `They won’t be able to join ${courseTitle} with this invitation.`
            : `${learnerName} loses access to ${courseTitle} and leaves the roster and gradebook. Their submitted work is kept, and you can invite them again.`
        }
        confirmLabel={invited ? 'Cancel invitation' : 'Remove'}
        onConfirm={() => removeLearnerAction(courseSlug, enrollmentId)}
      />
    </>
  )
}
