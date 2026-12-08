'use client'

import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { TeamRole } from '@/lms/types'

import { addTeamMemberAction } from './actions'

/** Add someone with an account to the teaching team, by email. */
export function AddTeamMember({
  courseSlug,
  roleOptions,
}: {
  courseSlug: string
  roleOptions: { value: TeamRole; label: string }[]
}) {
  const [state, formAction, pending] = React.useActionState(addTeamMemberAction, undefined)
  const [role, setRole] = React.useState<TeamRole>('grader')

  return (
    <Popover>
      <PopoverTrigger className={buttonVariants({ size: 'lg' })}>Add to team</PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-3 p-4">
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="courseSlug" value={courseSlug} />
          <input type="hidden" name="role" value={role} />
          <Field>
            <FieldLabel htmlFor="member-email">Email address</FieldLabel>
            <Input id="member-email" name="email" type="email" className="h-9" required />
            <FieldDescription>They need a Folio account already.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="member-role">Role</FieldLabel>
            <Select
              items={roleOptions}
              value={role}
              onValueChange={(value) => setRole(value as TeamRole)}
            >
              <SelectTrigger id="member-role" className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {roleOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {state?.error && <Notice live tone="warning" title={state.error} />}
          <Button type="submit" className="w-fit" disabled={pending}>
            {pending ? 'Adding…' : 'Add to team'}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}
