'use server'

import { redirect } from 'next/navigation'

import {
  addTeamMember,
  changeTeamRole,
  grantExtension,
  inviteLearners,
  isReviewOutcome,
  removeLearner,
  removeTeamMember,
  reviewSubmission,
  saveAnnouncement,
} from '@/lms/commands/teaching'
import { Invalid } from '@/lms/commands/shared'
import { revalidateCourse } from '@/lms/commands/shared'
import { formatDayTime, plural } from '@/lms/format'
import { Forbidden, getViewer, type Viewer } from '@/lms/viewer'

import type { ActionState } from './action-state'
import { withCourse } from './links'

/**
 * Server actions for the teaching screens. Each one hands the form's ids and
 * values to a command in `@/lms/commands/teaching`, which checks the viewer's
 * role and validates; errors come back as plain sentences for the form.
 */

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

async function run<T>(work: (viewer: Viewer) => Promise<T>): Promise<Result<T>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'You’re signed out. Sign in again, then retry.' }
  try {
    return { ok: true, value: await work(viewer) }
  } catch (error) {
    if (error instanceof Forbidden) {
      return { ok: false, error: 'You don’t have access to do this in this course.' }
    }
    if (error instanceof Invalid) return { ok: false, error: error.message }
    console.error(error)
    return { ok: false, error: 'Something went wrong and nothing was saved. Try again.' }
  }
}

function text(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

export async function reviewSubmissionAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const submissionId = text(formData, 'submissionId')
  const outcome = text(formData, 'outcome')
  if (!isReviewOutcome(outcome)) return { error: 'Choose whether to grade or ask for a revision.' }
  const scores: Record<string, string> = {}
  for (const [name, value] of formData) {
    if (name.startsWith('score:') && typeof value === 'string') scores[name.slice(6)] = value
  }
  const result = await run((viewer) =>
    reviewSubmission(viewer, {
      submissionId,
      outcome,
      scores,
      feedback: text(formData, 'feedback'),
    }),
  )
  if (!result.ok) return { error: result.error }
  revalidateCourse(result.value.courseSlug)
  redirect(`/teach/submissions/${submissionId}?returned=${outcome}`)
}

export async function grantExtensionAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const courseSlug = text(formData, 'courseSlug')
  const result = await run((viewer) =>
    grantExtension(viewer, {
      courseSlug,
      learnerId: text(formData, 'learnerId'),
      assignmentId: text(formData, 'assignmentId'),
      day: text(formData, 'day'),
      reason: text(formData, 'reason'),
      notify: text(formData, 'notify') === 'on',
    }),
  )
  if (!result.ok) return { error: result.error }
  revalidateCourse(courseSlug)
  const { until, notified } = result.value
  return {
    done: `The new deadline is ${formatDayTime(until)}.${notified ? ' An email with the new deadline is on its way.' : ''}`,
  }
}

export async function inviteLearnersAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const courseSlug = text(formData, 'courseSlug')
  const result = await run((viewer) =>
    inviteLearners(viewer, { courseSlug, emails: text(formData, 'emails') }),
  )
  if (!result.ok) return { error: result.error }
  revalidateCourse(courseSlug)
  const { invited, skipped } = result.value
  const parts = [
    invited > 0 ? `${plural(invited, 'invitation')} saved.` : 'No new invitations.',
    skipped > 0 ? `${plural(skipped, 'person was', 'people were')} already on the roster.` : '',
    invited > 0
      ? `${invited === 1 ? 'They’re' : 'Each one is'} getting an email with a link to the course.`
      : '',
  ]
  return { done: parts.filter(Boolean).join(' ') }
}

/** For confirm dialogs: resolves when removed, or with the reason it wasn't. */
export async function removeLearnerAction(
  courseSlug: string,
  enrollmentId: string,
): Promise<ActionState> {
  const result = await run((viewer) => removeLearner(viewer, { courseSlug, enrollmentId }))
  if (!result.ok) return { error: result.error }
  revalidateCourse(courseSlug)
  return { done: 'Removed from the course.' }
}

export async function changeTeamRoleAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const courseSlug = text(formData, 'courseSlug')
  const memberId = text(formData, 'memberId')
  const result = await run((viewer) =>
    changeTeamRole(viewer, { courseSlug, memberId, role: text(formData, 'role') }),
  )
  if (!result.ok) return { error: result.error }
  revalidateCourse(courseSlug)
  return { done: 'Access updated.' }
}

export async function addTeamMemberAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const courseSlug = text(formData, 'courseSlug')
  const result = await run((viewer) =>
    addTeamMember(viewer, {
      courseSlug,
      email: text(formData, 'email'),
      role: text(formData, 'role'),
    }),
  )
  if (!result.ok) return { error: result.error }
  revalidateCourse(courseSlug)
  redirect(withCourse(`/teach/people/team?member=${result.value.memberId}`, courseSlug))
}

/** For confirm dialogs: resolves when removed, or with the reason it wasn't. */
export async function removeTeamMemberAction(
  courseSlug: string,
  memberId: string,
): Promise<ActionState> {
  const result = await run((viewer) => removeTeamMember(viewer, { courseSlug, memberId }))
  if (!result.ok) return { error: result.error }
  revalidateCourse(courseSlug)
  return { done: 'Removed from the teaching team.' }
}

export async function saveAnnouncementAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const courseSlug = text(formData, 'courseSlug')
  const intent = text(formData, 'intent') === 'post' ? 'post' : 'draft'
  const result = await run((viewer) =>
    saveAnnouncement(viewer, {
      courseSlug,
      announcementId: text(formData, 'announcementId') || undefined,
      subject: text(formData, 'subject'),
      message: text(formData, 'message'),
      intent,
    }),
  )
  if (!result.ok) return { error: result.error }
  revalidateCourse(courseSlug)
  if (result.value.posted) redirect(withCourse('/teach/announcements?posted=1', courseSlug))
  redirect(withCourse(`/teach/announcements/new?draft=${result.value.id}&saved=1`, courseSlug))
}
