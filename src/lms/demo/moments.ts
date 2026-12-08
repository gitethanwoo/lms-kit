/**
 * The demo follows Maya through the course. A moment is a point on that
 * journey; `applyMoment` (in `./seed`) puts the database there, and the screen
 * index opens each screen at the moment it depicts.
 *
 * Only Maya's progress, quiz and Light study change with the moment, plus
 * Alex's extension and the archive of Working with shadow. Everything else is
 * as seeded.
 */
export const moments = [
  'enrolled',
  'watching',
  'quiz',
  'quiz-done',
  'drafting',
  'submitted',
  'revision-requested',
  'resubmitted',
  'graded',
  'lesson-archived',
] as const

export type Moment = (typeof moments)[number]

export const momentLabels: Record<Moment, string> = {
  enrolled: 'Maya has just enrolled',
  watching: 'Maya is part way through Finding light',
  quiz: 'Maya is taking the Reading light quiz',
  'quiz-done': 'Maya has finished the quiz',
  drafting: 'Maya is preparing her Light study',
  submitted: 'Maya has submitted her Light study',
  'revision-requested': 'Nora has asked for a revision',
  resubmitted: 'Maya has resubmitted',
  graded: 'Nora has returned the grade',
  'lesson-archived': 'Working with shadow has been archived',
}

/** The point most instructor screens show: work waiting in the queue. */
export const defaultMoment: Moment = 'submitted'

export function isMoment(value: unknown): value is Moment {
  return typeof value === 'string' && (moments as readonly string[]).includes(value)
}

export function resolveMoment(value: unknown, fallback: Moment = defaultMoment): Moment {
  const first = Array.isArray(value) ? value[0] : value
  return isMoment(first) ? first : fallback
}

export function atOrAfter(moment: Moment, point: Moment) {
  return moments.indexOf(moment) >= moments.indexOf(point)
}
