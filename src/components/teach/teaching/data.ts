import type { Moment } from '@/lms/demo/moments'
import {
  currentRubric,
  findOutlineItem,
  getAssignment,
  getCourse,
  getProgress,
  getSubmission,
  listQuizAttempts,
  listSubmissions,
  outlineItems,
  getQuiz,
  type PlacedItem,
} from '@/lms/queries'
import type { Assignment, Course, Quiz, Review, Submission } from '@/lms/types'

/**
 * Helpers for the instructor teaching screens (submissions, gradebook,
 * people, announcements). Built only on `@/lms/queries`.
 */

/** The demo has one teaching course; the workspace screens show it. */
export const teachingCourseSlug = 'photographic-eye'

export function teachingCourse(moment: Moment): Course {
  return getCourse(teachingCourseSlug, { moment })
}

/** Keep the demo moment on links between screens. */
export function withMoment(href: string, moment: Moment) {
  const [path, query = ''] = href.split('?')
  const params = new URLSearchParams(query)
  params.set('moment', moment)
  return `${path}?${params.toString()}`
}

export function courseAssignments(course: Course): Assignment[] {
  return outlineItems(course)
    .filter((item) => item.kind === 'assignment')
    .map((item) => getAssignment(course.slug, item.slug))
}

export function courseQuizzes(course: Course): Quiz[] {
  return outlineItems(course)
    .filter((item) => item.kind === 'quiz')
    .map((item) => getQuiz(course.slug, item.slug))
}

/** Every learner's work on every assignment in the course. */
export function courseSubmissions(course: Course, moment: Moment) {
  return courseAssignments(course).flatMap((assignment) =>
    listSubmissions(assignment.slug, { moment }).map((row) => ({ ...row, assignment })),
  )
}

export function findSubmissionRow(course: Course, id: string, moment: Moment) {
  return courseSubmissions(course, moment).find((row) => row.submission.id === id)
}

/**
 * Demo prefill for a review form: the review this attempt receives later in
 * the demo journey, so the screen matches the atlas. Real data would start
 * from the grader's saved draft instead.
 */
export function demoReviewFor(submission: Submission, attemptNumber: number): Review | undefined {
  for (const point of ['revision-requested', 'graded'] as const) {
    const later = getSubmission(submission.assignmentSlug, submission.learnerId, { moment: point })
    const review = later.attempts.find((attempt) => attempt.number === attemptNumber)?.review
    if (review) return review
  }
  return undefined
}

/** One line on what a learner is doing now, for the roster. */
export function learnerActivity(course: Course, learnerId: string, moment: Moment) {
  for (const assignment of courseAssignments(course)) {
    const submission = getSubmission(assignment.slug, learnerId, { moment })
    switch (submission.status) {
      case 'submitted':
        return `${assignment.title} submitted`
      case 'resubmitted':
        return `${assignment.title} resubmitted`
      case 'revision-requested':
        return `Revising ${assignment.title}`
      case 'graded':
        return `${assignment.title} graded`
    }
  }
  const progress = getProgress(learnerId, course.slug, { moment })
  if (progress.completedAt) return 'Course complete'
  const current: PlacedItem | undefined = progress.current
    ? findOutlineItem(course, progress.current.slug)
    : undefined
  return current ? current.title : 'Not started'
}

export function quizResult(quiz: Quiz, learnerId: string, moment: Moment) {
  const attempts = listQuizAttempts(quiz.slug, learnerId, { moment }).filter((attempt) => attempt.submittedAt)
  const latest = attempts[attempts.length - 1]
  if (!latest) return undefined
  const correct = quiz.questions.filter((question, index) => latest.answers[index] === question.correct).length
  return { attempts, latest, correct, total: quiz.questions.length }
}

export function rubricFor(assignment: Assignment) {
  return currentRubric(assignment).criteria
}
