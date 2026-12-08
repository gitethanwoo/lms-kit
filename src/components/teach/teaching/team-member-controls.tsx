'use client'

import * as React from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { TeamRole } from '@/lms/types'

import { changeTeamRoleAction, removeTeamMemberAction } from './actions'
import { ConfirmDialog } from './confirm-dialog'

type RoleOption = { value: TeamRole; label: string; description: string }

/**
 * A member's role, changed in place. The change saves at once and confirms
 * with a toast; a refusal puts the old role back.
 */
export function TeamRoleSelect({
  courseSlug,
  memberId,
  memberName,
  role,
  roleOptions,
}: {
  courseSlug: string
  memberId: string
  memberName: string
  role: TeamRole
  roleOptions: RoleOption[]
}) {
  const [current, setCurrent] = React.useState(role)
  const [pending, startTransition] = React.useTransition()

  return (
    <Select
      items={roleOptions}
      value={current}
      disabled={pending}
      onValueChange={(value) => {
        const next = value as TeamRole
        const previous = current
        setCurrent(next)
        startTransition(async () => {
          const formData = new FormData()
          formData.set('courseSlug', courseSlug)
          formData.set('memberId', memberId)
          formData.set('role', next)
          const result = await changeTeamRoleAction(undefined, formData)
          if (result?.error) {
            setCurrent(previous)
            toast.error(result.error)
            return
          }
          const label = roleOptions.find((option) => option.value === next)?.label ?? next
          const article = /^[aeiou]/i.test(label) ? 'an' : 'a'
          toast.success(`${memberName} is now ${article} ${label.toLowerCase()}`)
        })
      }}
    >
      <SelectTrigger aria-label={`${memberName}’s role`} className="h-9 w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false} className="w-72">
        {roleOptions.map((option) => (
          <SelectItem key={option.value} value={option.value} className="items-start py-2">
            <span className="flex flex-col gap-0.5 whitespace-normal">
              <span className="font-medium">{option.label}</span>
              <span className="text-muted-foreground">{option.description}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Take someone off the teaching team, after asking. */
export function RemoveFromTeam({
  courseSlug,
  courseTitle,
  memberId,
  memberName,
}: {
  courseSlug: string
  courseTitle: string
  memberId: string
  memberName: string
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Remove
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Remove ${memberName} from the team?`}
        description={`${memberName} loses access to teach ${courseTitle}. You can add them again later.`}
        confirmLabel="Remove"
        onConfirm={async () => {
          const result = await removeTeamMemberAction(courseSlug, memberId)
          if (!result?.error) toast.success(`Removed ${memberName} from the team`)
          return result
        }}
      />
    </>
  )
}
