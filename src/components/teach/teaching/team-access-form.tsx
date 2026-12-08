'use client'

import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Permission, TeamRole } from '@/lms/types'

type Permissions = Record<string, Permission>

/**
 * A team member's role and what it lets them do. Permissions come from the
 * role, so changing the role previews the new access before saving.
 */
export function TeamAccessForm({
  memberName,
  initialRole,
  isOwner,
  roleOptions,
  permissionLabels,
  permissionValueLabels,
  permissionsByRole,
  reviewers,
  initialReviewer,
}: {
  memberName: string
  initialRole: TeamRole
  isOwner: boolean
  roleOptions: { value: TeamRole; label: string }[]
  permissionLabels: Record<string, string>
  permissionValueLabels: Record<Permission, string>
  permissionsByRole: Record<TeamRole, Permissions>
  reviewers: { value: string; label: string }[]
  initialReviewer: string
}) {
  const [role, setRole] = React.useState<TeamRole>(initialRole)
  const [reviewer, setReviewer] = React.useState(initialReviewer)
  const [saved, setSaved] = React.useState(false)
  const permissions = permissionsByRole[role]
  const needsHandoff = Object.values(permissions).includes('requires-instructor')

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        setSaved(true)
      }}
    >
      <Field>
        <FieldLabel htmlFor="team-role">Role</FieldLabel>
        <Select
          items={roleOptions}
          value={role}
          disabled={isOwner}
          onValueChange={(value) => {
            setRole(value as TeamRole)
            setSaved(false)
          }}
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
        {isOwner && <FieldDescription>The course owner always has full access.</FieldDescription>}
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
        <section aria-labelledby="handoff-title" className="flex flex-col gap-3 border-t pt-6">
          <h3 id="handoff-title" className="text-base font-semibold">
            Review handoff
          </h3>
          <Field>
            <FieldLabel htmlFor="handoff">Send drafts to</FieldLabel>
            <Select
              items={reviewers}
              value={reviewer}
              onValueChange={(value) => {
                setReviewer(String(value))
                setSaved(false)
              }}
            >
              <SelectTrigger id="handoff" className="h-9 w-full max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {reviewers.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription>They publish lessons {memberName.split(' ')[0]} prepares.</FieldDescription>
          </Field>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-5">
        {saved && (
          <Notice live tone="success" title={`Access updated for ${memberName}`} className="mr-auto py-2" />
        )}
        <Button type="submit" size="lg" disabled={isOwner}>
          Save access
        </Button>
      </div>
    </form>
  )
}
