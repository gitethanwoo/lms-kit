import {
  alexExtension,
  announcements,
  assignments,
  courses,
  editConflict,
  enrollments,
  files,
  lessonRevisions,
  lessons,
  otherQuizAttempts,
  otherSubmissions,
  people,
  personas,
  quizzes,
  team,
} from './demo/data'
import {
  atOrAfter,
  defaultMoment,
  mayaLightStudy,
  mayaProgress,
  mayaQuizAttempt,
  type Moment,
} from './demo/moments'
import type {
  Assignment,
  Course,
  GradeEvent,
  LearnerProgress,
  Lesson,
  OutlineItem,
  Permission,
  Person,
  Quiz,
  QuizAttempt,
  Role,
  Submission,
  TeamRole,
} from './types'

/**
 * Read model for the screens. Every function here returns demo data for now;
 * they become Payload queries when the collections exist. Keep the screens
 * talking to this module, not to `./demo`.
 */

type At = { moment?: Moment }

function notFound(what: string): never {
  throw new Error(`Not found: ${what}`)
}

// People

export function getPerson(id: string): Person {
  return people.find((person) => person.id === id) ?? notFound(`person ${id}`)
}

export function findPerson(id: string): Person | undefined {
  return people.find((person) => person.id === id)
}

/** The demo user shown in each workspace's account control. */
export function getPersona(role: Role): Person {
  return getPerson(personas[role])
}

// Courses and outline

export function listCourses({ moment = defaultMoment }: At = {}): Course[] {
  return courses.map((course) => withMoment(course, moment))
}

export function findCourse(slug: string, { moment = defaultMoment }: At = {}) {
  const course = courses.find((candidate) => candidate.slug === slug)
  return course && withMoment(course, moment)
}

export function getCourse(slug: string, at: At = {}): Course {
  return findCourse(slug, at) ?? notFound(`course ${slug}`)
}

/** Working with shadow is archived at the end of the demo journey. */
function withMoment(course: Course, moment: Moment): Course {
  if (course.slug !== 'photographic-eye' || !atOrAfter(moment, 'lesson-archived')) return course
  return {
    ...course,
    modules: course.modules.map((module) => ({
      ...module,
      items: module.items.map((item) =>
        item.slug === 'working-with-shadow' ? { ...item, state: 'archived' as const } : item,
      ),
    })),
  }
}

export type PlacedItem = OutlineItem & { moduleTitle: string; moduleNumber: string }

/** Every item in outline order, archived ones included. */
export function outlineItems(course: Course): PlacedItem[] {
  return course.modules.flatMap((module) =>
    module.items.map((item) => ({ ...item, moduleTitle: module.title, moduleNumber: module.number })),
  )
}

/** What learners can see: published items in order. */
export function learnerItems(course: Course): PlacedItem[] {
  return outlineItems(course).filter((item) => item.state === 'published')
}

export function findOutlineItem(course: Course, slug: string) {
  return outlineItems(course).find((item) => item.slug === slug)
}

/** Count of published items with unpublished edits, plus never-published drafts. */
export function draftCount(course: Course) {
  return outlineItems(course).filter((item) => item.hasDraft || item.state === 'draft').length
}

// Content

export function findLesson(courseSlug: string, slug: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.courseSlug === courseSlug && lesson.slug === slug)
}

export function getLesson(courseSlug: string, slug: string): Lesson {
  return findLesson(courseSlug, slug) ?? notFound(`lesson ${slug}`)
}

export function getFile(id: string) {
  return files.find((file) => file.id === id) ?? notFound(`file ${id}`)
}

/** Lessons whose published or draft content uses a file. */
export function lessonsUsingFile(fileId: string): Lesson[] {
  return lessons.filter((lesson) =>
    [...(lesson.published?.blocks ?? []), ...(lesson.draft?.blocks ?? [])].some(
      (block) => block.type === 'file' && block.fileId === fileId,
    ),
  )
}

export function findAssignment(courseSlug: string, slug: string): Assignment | undefined {
  return assignments.find((item) => item.courseSlug === courseSlug && item.slug === slug)
}

export function getAssignment(courseSlug: string, slug: string): Assignment {
  return findAssignment(courseSlug, slug) ?? notFound(`assignment ${slug}`)
}

/** The rubric learners are graded against. */
export function currentRubric(assignment: Assignment) {
  const published = assignment.versions.filter((version) => version.state === 'published')
  return published[published.length - 1] ?? assignment.versions[0]
}

export function rubricTotal(criteria: { points: number }[]) {
  return criteria.reduce((sum, criterion) => sum + criterion.points, 0)
}

export function findQuiz(courseSlug: string, slug: string): Quiz | undefined {
  return quizzes.find((quiz) => quiz.courseSlug === courseSlug && quiz.slug === slug)
}

export function getQuiz(courseSlug: string, slug: string): Quiz {
  return findQuiz(courseSlug, slug) ?? notFound(`quiz ${slug}`)
}

export function lessonHistory(lessonSlug: string) {
  return lessonRevisions.filter((revision) => revision.lessonSlug === lessonSlug)
}

export function getEditConflict() {
  return editConflict
}

// Learners

export function listRoster(courseSlug: string) {
  return enrollments
    .filter((enrollment) => enrollment.courseSlug === courseSlug)
    .map((enrollment) => ({ ...enrollment, person: getPerson(enrollment.learnerId) }))
}

export function getProgress(
  learnerId: string,
  courseSlug: string,
  { moment = defaultMoment }: At = {},
): LearnerProgress {
  if (learnerId === 'maya-chen' && courseSlug === 'photographic-eye') return mayaProgress(moment)
  if (learnerId === 'alex-rivera') {
    return {
      learnerId,
      courseSlug,
      completed: ['getting-started'],
      current: { slug: 'finding-light', positionSeconds: 40 },
    }
  }
  return {
    learnerId,
    courseSlug,
    completed: ['getting-started', 'finding-light', 'reading-light', 'working-with-shadow'],
    current: { slug: 'light-study' },
  }
}

/** Why an item is locked for a learner, or undefined when it is open. */
export function lockReason(course: Course, item: OutlineItem, progress: LearnerProgress) {
  if (item.kind !== 'lesson') return undefined
  const lesson = findLesson(course.slug, item.slug)
  if (!lesson || lesson.release.type !== 'after') return undefined
  const prerequisite = lesson.release.lessonSlug
  if (progress.completed.includes(prerequisite)) return undefined
  const title = findOutlineItem(course, prerequisite)?.title ?? prerequisite
  return `Complete ${title} to unlock this lesson.`
}

// Quizzes

export function listQuizAttempts(
  quizSlug: string,
  learnerId: string,
  { moment = defaultMoment }: At = {},
): QuizAttempt[] {
  if (learnerId === 'maya-chen') {
    const attempt = mayaQuizAttempt(moment)
    return attempt && attempt.quizSlug === quizSlug ? [attempt] : []
  }
  return otherQuizAttempts.filter(
    (attempt) => attempt.quizSlug === quizSlug && attempt.learnerId === learnerId,
  )
}

export function quizScore(quiz: Quiz, attempt: QuizAttempt) {
  const correct = quiz.questions.filter((question, index) => attempt.answers[index] === question.correct).length
  return { correct, total: quiz.questions.length, passed: correct >= quiz.passMark }
}

// Assignments and submissions

export function getSubmission(
  assignmentSlug: string,
  learnerId: string,
  { moment = defaultMoment }: At = {},
): Submission {
  if (assignmentSlug === 'light-study' && learnerId === 'maya-chen') return mayaLightStudy(moment)
  const submission = otherSubmissions.find(
    (candidate) => candidate.assignmentSlug === assignmentSlug && candidate.learnerId === learnerId,
  )
  if (!submission) {
    return { id: `${assignmentSlug}-${learnerId}`, assignmentSlug, learnerId, status: 'not-started', attempts: [] }
  }
  // Nora grants Alex's extension after reviewing Maya's first submission (screen 28).
  if (learnerId === alexExtension.learnerId && atOrAfter(moment, 'revision-requested')) {
    return { ...submission, extendedTo: alexExtension.until }
  }
  return submission
}

export function getSubmissionById(id: string, at: At = {}) {
  const [assignmentSlug, learnerId] = splitSubmissionId(id)
  return getSubmission(assignmentSlug, learnerId, at)
}

/** Submission ids are `<assignment>-<learner>`; learner ids hold one hyphen. */
function splitSubmissionId(id: string): [string, string] {
  const parts = id.split('-')
  const learnerId = parts.slice(-2).join('-')
  const assignmentSlug = parts.slice(0, -2).join('-')
  return [assignmentSlug, learnerId]
}

export function listSubmissions(assignmentSlug: string, at: At = {}) {
  const course = assignments.find((item) => item.slug === assignmentSlug)?.courseSlug
  return enrollments
    .filter((enrollment) => enrollment.courseSlug === course && enrollment.status === 'enrolled')
    .map((enrollment) => ({
      learner: getPerson(enrollment.learnerId),
      submission: getSubmission(assignmentSlug, enrollment.learnerId, at),
    }))
}

/** Work an instructor still has to look at. */
export function needsReview(submission: Submission) {
  return submission.status === 'submitted' || submission.status === 'resubmitted'
}

export function latestAttempt(submission: Submission) {
  return submission.attempts[submission.attempts.length - 1]
}

export function attemptLabel(number: number) {
  return number === 1 ? 'First submission' : `Revision ${number - 1}`
}

export function attemptScore(review: { scores: Record<string, number> } | undefined) {
  if (!review) return undefined
  return Object.values(review.scores).reduce((sum, score) => sum + score, 0)
}

export function gradeHistory(submission: Submission): GradeEvent[] {
  const events: GradeEvent[] = []
  for (const attempt of submission.attempts) {
    events.push({
      at: attempt.submittedAt,
      label: attempt.number === 1 ? 'Submitted' : 'Resubmitted',
      detail: attempt.file.name,
    })
    if (attempt.review) {
      events.push({
        at: attempt.review.at,
        label: attempt.review.outcome === 'graded' ? 'Graded' : 'Revision requested',
        detail: `By ${getPerson(attempt.review.reviewerId).name}`,
      })
    } else {
      events.push({
        at: attempt.submittedAt,
        label: 'Awaiting review',
        detail: 'Assigned to Nora Ellis',
      })
    }
  }
  return events
}

export function getExtension(learnerId: string, assignmentSlug: string) {
  return alexExtension.learnerId === learnerId && alexExtension.assignmentSlug === assignmentSlug
    ? alexExtension
    : undefined
}

// Teaching team

export function listTeam(courseSlug: string) {
  return (team[courseSlug] ?? []).map((member) => ({ ...member, person: getPerson(member.personId) }))
}

export const permissionLabels = {
  editContent: 'Edit course content',
  publishLessons: 'Publish lessons',
  gradeSubmissions: 'Grade submissions',
} as const

export function permissionsFor(role: TeamRole): Record<keyof typeof permissionLabels, Permission> {
  switch (role) {
    case 'instructor':
      return { editContent: 'allowed', publishLessons: 'allowed', gradeSubmissions: 'allowed' }
    case 'editor':
      return { editContent: 'allowed', publishLessons: 'requires-instructor', gradeSubmissions: 'not-allowed' }
    case 'grader':
      return { editContent: 'not-allowed', publishLessons: 'not-allowed', gradeSubmissions: 'allowed' }
  }
}

// Announcements

export function listAnnouncements(courseSlug: string) {
  return announcements.filter((announcement) => announcement.courseSlug === courseSlug)
}
