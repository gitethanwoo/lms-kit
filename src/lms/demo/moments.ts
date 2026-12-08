import type { LearnerProgress, QuizAttempt, Submission } from '../types'
import { submissionFiles } from './data'

/**
 * The demo follows Maya through the course. A moment is a point on that
 * journey; screens that depict a particular point default to it, and any
 * screen accepts `?moment=` so a reviewer can see other points.
 *
 * Only Maya's progress, quiz and Light study change with the moment, plus the
 * archive of Working with shadow at the very end. Everything else is fixed.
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

export function mayaProgress(moment: Moment): LearnerProgress {
  const base = { learnerId: 'maya-chen', courseSlug: 'photographic-eye' }
  switch (moment) {
    case 'enrolled':
      return { ...base, completed: [], current: { slug: 'getting-started' } }
    case 'watching':
      return {
        ...base,
        completed: ['getting-started'],
        current: { slug: 'finding-light', positionSeconds: 102 },
      }
    case 'quiz':
      return {
        ...base,
        completed: ['getting-started', 'finding-light'],
        current: { slug: 'reading-light' },
      }
    case 'quiz-done':
      return {
        ...base,
        completed: ['getting-started', 'finding-light', 'reading-light'],
        current: { slug: 'working-with-shadow' },
      }
    case 'drafting':
    case 'submitted':
    case 'revision-requested':
    case 'resubmitted':
      return {
        ...base,
        completed: ['getting-started', 'finding-light', 'reading-light', 'working-with-shadow'],
        current: { slug: 'light-study' },
      }
    case 'graded':
    case 'lesson-archived':
      return {
        ...base,
        completed: [
          'getting-started',
          'finding-light',
          'reading-light',
          'working-with-shadow',
          'light-study',
        ],
        completedAt: '2026-12-11T10:05:00',
      }
  }
}

export function mayaQuizAttempt(moment: Moment): QuizAttempt | undefined {
  if (!atOrAfter(moment, 'quiz')) return undefined
  if (moment === 'quiz') {
    return { quizSlug: 'reading-light', learnerId: 'maya-chen', number: 1, answers: [0, 0, null] }
  }
  return {
    quizSlug: 'reading-light',
    learnerId: 'maya-chen',
    number: 1,
    answers: [0, 0, 0],
    submittedAt: '2026-12-09T18:02:00',
  }
}

const firstAttempt = {
  number: 1,
  file: submissionFiles.first,
  note: 'I waited for the figure to cross the shadow.',
  submittedAt: '2026-12-10T09:14:00',
}

const revisionRequest = {
  reviewerId: 'nora-ellis',
  at: '2026-12-10T11:20:00',
  scores: {},
  feedback: 'Keep the figure inside the edge of the light.',
  outcome: 'revision-requested' as const,
}

const secondAttempt = {
  number: 2,
  file: submissionFiles.revised,
  submittedAt: '2026-12-10T15:40:00',
}

const finalGrade = {
  reviewerId: 'nora-ellis',
  at: '2026-12-11T10:05:00',
  scores: { 'use-of-light': 4, composition: 5 },
  feedback: 'The figure now sits clearly inside the light.',
  outcome: 'graded' as const,
}

export function mayaLightStudy(moment: Moment): Submission {
  const base = { id: 'light-study-maya-chen', assignmentSlug: 'light-study', learnerId: 'maya-chen' }

  if (!atOrAfter(moment, 'drafting')) return { ...base, status: 'not-started', attempts: [] }

  switch (moment) {
    case 'drafting':
      return {
        ...base,
        status: 'draft',
        attempts: [],
        draft: {
          file: submissionFiles.first,
          note: firstAttempt.note,
          savedAt: '2026-12-10T08:52:00',
        },
      }
    case 'submitted':
      return { ...base, status: 'submitted', attempts: [firstAttempt] }
    case 'revision-requested':
      return {
        ...base,
        status: 'revision-requested',
        attempts: [{ ...firstAttempt, review: revisionRequest }],
        draft: { file: submissionFiles.revised, savedAt: '2026-12-10T15:31:00' },
      }
    case 'resubmitted':
      return {
        ...base,
        status: 'resubmitted',
        attempts: [{ ...firstAttempt, review: revisionRequest }, secondAttempt],
      }
    default:
      return {
        ...base,
        status: 'graded',
        attempts: [
          { ...firstAttempt, review: revisionRequest },
          { ...secondAttempt, review: finalGrade },
        ],
      }
  }
}
