import type { ItemKind, LessonFormat, SubmissionStatus, TeamRole } from './types'

import { timeZone } from './time'

/**
 * Display helpers. Dates are shown in the app's time zone (see `./time`), so
 * the server and the browser render the same text.
 */

const locale = 'en-US'

function date(iso: string) {
  return new Date(iso)
}

/** "Friday" */
export function formatWeekday(iso: string) {
  return date(iso).toLocaleDateString(locale, { weekday: 'long', timeZone })
}

/** "9:14 AM" */
export function formatTime(iso: string) {
  return date(iso).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', timeZone })
}

/** "Thursday, 9:14 AM" */
export function formatDayTime(iso: string) {
  return `${formatWeekday(iso)}, ${formatTime(iso)}`
}

/** "Thu, Dec 10, 9:14 AM" */
export function formatDateTime(iso: string) {
  return date(iso).toLocaleString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  })
}

/** "Dec 10" */
export function formatDate(iso: string) {
  return date(iso).toLocaleDateString(locale, { month: 'short', day: 'numeric', timeZone })
}

/** "Due Friday" */
export function formatDue(iso: string) {
  return `Due ${formatWeekday(iso)}`
}

/** 272 → "4:32" */
export function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const rest = Math.floor(seconds % 60)
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function formatScore(score: number | undefined, total: number) {
  return `${score ?? '—'} / ${total}`
}

export function formatList(items: string[]) {
  return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items)
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`
}

export const submissionStatusLabels: Record<SubmissionStatus, string> = {
  'not-started': 'Not started',
  draft: 'Draft saved',
  submitted: 'Awaiting review',
  'revision-requested': 'Revision requested',
  resubmitted: 'Resubmitted',
  graded: 'Graded',
  missing: 'Missing',
}

export const itemKindLabels: Record<ItemKind, string> = {
  lesson: 'Lesson',
  quiz: 'Quiz',
  assignment: 'Assignment',
}

export const lessonFormatLabels: Record<LessonFormat, string> = {
  video: 'Video lesson',
  reading: 'Reading',
}

export const teamRoleLabels: Record<TeamRole, string> = {
  instructor: 'Instructor',
  editor: 'Editor',
  grader: 'Grader',
}

/** When a lesson counts as done. */
export const completionRuleLabels = {
  'learner-marks-complete': 'The learner marks it complete',
  'after-video': 'The learner watches the video',
} as const

/** What each role can do, shown where a role is picked. */
export const teamRoleDescriptions: Record<TeamRole, string> = {
  instructor: 'Edits, publishes and grades everything in the course.',
  editor: 'Edits lessons. An instructor publishes their changes.',
  grader: 'Grades submissions. Can’t edit the course.',
}
