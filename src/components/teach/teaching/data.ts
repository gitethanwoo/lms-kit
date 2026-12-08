import {
  currentRubric,
  findAssignment,
  findOutlineItem,
  findQuiz,
  getProgress,
  getSubmission,
  learnerItems,
  listQuizAttempts,
  listRoster,
  listSubmissions,
} from '@/lms/queries'
import type { Assignment, Course, Quiz } from '@/lms/types'
import { can, courseRole, requireTeacher, teachingCourses, type Viewer } from '@/lms/viewer'

/**
 * Reads for the instructor teaching screens (submissions, gradebook, people,
 * announcements), built on `@/lms/queries`.
 */

/** What a screen lets the viewer do: review work, or run the course. */
export type Need = 'grade' | 'instruct'

export function allows(viewer: Viewer, courseSlug: string, need: Need) {
  return need === 'grade'
    ? can(viewer, courseSlug, 'gradeSubmissions')
    : courseRole(viewer, courseSlug) === 'instructor'
}

/**
 * The viewer and the course a workspace screen shows: `?course=` when given,
 * else the first course with enrolled learners, else the first course. Only
 * courses where the viewer may do what the screen does are offered; `course`
 * is empty when there are none (or `?course=` names another).
 */
export async function teachingWorkspace(
  courseSlug: string | undefined,
  need: Need,
  prefer?: (course: Course) => Promise<boolean>,
) {
  const viewer = await requireTeacher()
  const courses = (await teachingCourses(viewer)).filter((course) =>
    allows(viewer, course.slug, need),
  )
  if (courseSlug) {
    return { viewer, courses, course: courses.find((course) => course.slug === courseSlug) }
  }
  const pick = prefer ?? hasLearners
  for (const course of courses) if (await pick(course)) return { viewer, courses, course }
  return { viewer, courses, course: courses[0] }
}

async function hasLearners(course: Course) {
  return (await listRoster(course.slug)).some((row) => row.status === 'enrolled')
}

/** Published assignments, in outline order. */
export async function courseAssignments(course: Course): Promise<Assignment[]> {
  const assignments = await Promise.all(
    learnerItems(course)
      .filter((item) => item.kind === 'assignment')
      .map((item) => findAssignment(course.slug, item.slug)),
  )
  return assignments.filter((assignment): assignment is Assignment => Boolean(assignment))
}

/** Published quizzes, in outline order. */
export async function courseQuizzes(course: Course): Promise<Quiz[]> {
  const quizzes = await Promise.all(
    learnerItems(course)
      .filter((item) => item.kind === 'quiz')
      .map((item) => findQuiz(course.slug, item.slug)),
  )
  return quizzes.filter((quiz): quiz is Quiz => Boolean(quiz))
}

/** Every enrolled learner's work on every assignment in the course. */
export async function courseSubmissions(course: Course) {
  const assignments = await courseAssignments(course)
  const rows = await Promise.all(
    assignments.map(async (assignment) =>
      (await listSubmissions(assignment)).map((row) => ({ ...row, assignment })),
    ),
  )
  return rows.flat()
}

/** One line on what a learner is doing now, for the roster. */
export async function learnerActivity(course: Course, learnerId: string) {
  for (const assignment of await courseAssignments(course)) {
    const submission = await getSubmission(assignment, learnerId)
    switch (submission.status) {
      case 'submitted':
        return `${assignment.title} submitted`
      case 'resubmitted':
        return `${assignment.title} resubmitted`
      case 'revision-requested':
        return `Revising ${assignment.title}`
      case 'graded':
        return `${assignment.title} graded`
      case 'missing':
        return `${assignment.title} missing`
    }
  }
  const progress = await getProgress(learnerId, course.slug)
  if (progress.completedAt) return 'Course complete'
  const current = progress.current ? findOutlineItem(course, progress.current.slug) : undefined
  return current ? current.title : 'Not started'
}

/** A learner's finished quiz attempts and the latest score, if any. */
export async function quizResult(quiz: Quiz, learnerId: string) {
  const attempts = (await listQuizAttempts(quiz, learnerId)).filter(
    (attempt) => attempt.submittedAt,
  )
  const latest = attempts[attempts.length - 1]
  if (!latest) return undefined
  const correct = quiz.questions.filter(
    (question, index) => latest.answers[index] === question.correct,
  ).length
  return { attempts, latest, correct, total: quiz.questions.length }
}

export function rubricFor(assignment: Assignment) {
  return currentRubric(assignment).criteria
}
