'use client'

import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import type { Permission, TeamRole } from '@/lms/types'

import { changeTeamRoleAction, removeTeamMemberAction } from './actions'
import { ConfirmDialog } from './confirm-dialog'

type Permissions = Record<string, Permission>

/**
 * A team member's role and what it lets them do. Permissions come from the
 * role, so changing the role previews the new access before saving.
 */
export function TeamAccessForm({
  courseSlug,
  courseTitle,
  memberId,
  memberName,
  initialRole,
  locked,
  roleOptions,
  permissionLabels,
  permissionValueLabels,
  permissionsByRole,
  instructorNames,
}: {
  courseSlug: string
  courseTitle: string
  memberId: string
  memberName: string
  initialRole: TeamRole
  /** Why this member's role can't change or they can't be removed, if so. */
  locked?: string
  roleOptions: { value: TeamRole; label: string }[]
  permissionLabels: Record<string, string>
  permissionValueLabels: Record<Permission, string>
  permissionsByRole: Record<TeamRole, Permissions>
  instructorNames: string
}) {
  const [state, formAction, pending] = React.useActionState(changeTeamRoleAction, undefined)
  const [role, setRole] = React.useState<TeamRole>(initialRole)
  const [savedRole, setSavedRole] = React.useState<TeamRole | null>(null)
  const [removing, setRemoving] = React.useState(false)
  const permissions = permissionsByRole[role]
  const needsHandoff = Object.values(permissions).includes('requires-instructor')
  const showResult = state && savedRole === role

  return (
    <>
      <form action={formAction} onSubmit={() => setSavedRole(role)} className="flex flex-col gap-8">
        <Input type="hidden" name="courseSlug" value={courseSlug} />
        <Input type="hidden" name="memberId" value={memberId} />
        <Input type="hidden" name="role" value={role} />
        <Field>
          <FieldLabel htmlFor="team-role">Role</FieldLabel>
          <Select
            items={roleOptions}
            value={role}
            disabled={Boolean(locked) || pending}
            onValueChange={(value) => setRole(value as TeamRole)}
          >
            <SelectTrigger id="team-role" className="h-9 w-full max-w-xs">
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
          {locked && <FieldDescription>{locked}</FieldDescription>}
        </Field>

        <section aria-labelledby="permissions-title" className="flex flex-col gap-3">
          <h3 id="permissions-title" className="text-base font-semibold">
            Permissions
          </h3>
          <dl className="divide-y rounded-lg border">
            {Object.entries(permissionLabels).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <dt>{label}</dt>
                <dd
                  className={
                    permissions[key] === 'allowed' ? 'font-medium' : 'text-muted-foreground'
                  }
                >
                  {permissionValueLabels[permissions[key]]}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {needsHandoff && (
          <section aria-labelledby="handoff-title" className="flex flex-col gap-1.5 border-t pt-6">
            <h3 id="handoff-title" className="text-base font-semibold">
              Review handoff
            </h3>
            <p className="text-sm text-muted-foreground">
              Lessons {memberName.split(' ')[0]} prepares go to the course’s instructors to publish:{' '}
              {instructorNames}.
            </p>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-5">
          {showResult && state.error && (
            <Notice live tone="warning" title={state.error} className="mr-auto py-2" />
          )}
          {showResult && state.done && (
            <Notice
              live
              tone="success"
              title={`Access updated for ${memberName}`}
              className="mr-auto py-2"
            />
          )}
          {!locked && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              disabled={pending}
              onClick={() => setRemoving(true)}
            >
              Remove from team
            </Button>
          )}
          <Button
            type="submit"
            size="lg"
            disabled={Boolean(locked) || pending || role === initialRole}
          >
            {pending ? 'Saving…' : 'Save access'}
          </Button>
        </div>
      </form>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={`Remove ${memberName} from the team?`}
        description={`${memberName} loses access to teach ${courseTitle}. You can add them again later.`}
        confirmLabel="Remove"
        onConfirm={() => removeTeamMemberAction(courseSlug, memberId)}
      />
    </>
  )
}
