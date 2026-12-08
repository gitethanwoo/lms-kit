import { Notice } from '@/components/lms/notice'
import { teamRoleLabels } from '@/lms/format'
import type { TeamRole } from '@/lms/types'

/** Says plainly what the viewer can't do here, so missing buttons aren't a mystery. */
export function AccessNotice({
  role,
  canEdit,
  canPublish,
  instructor,
  className,
}: {
  role: TeamRole
  canEdit: boolean
  canPublish: boolean
  /** The course instructor's name. */
  instructor: string
  className?: string
}) {
  if (!canEdit) {
    const label = teamRoleLabels[role].toLowerCase()
    return (
      <Notice
        className={className}
        title={`You’re a ${label} on this course, so you can look but not edit.`}
      >
        Ask {instructor} if you need to change course content.
      </Notice>
    )
  }
  if (!canPublish) {
    return (
      <Notice className={className} title="You can save drafts. Publishing needs the instructor.">
        Save your changes, then ask {instructor} to review and publish them.
      </Notice>
    )
  }
  return null
}
