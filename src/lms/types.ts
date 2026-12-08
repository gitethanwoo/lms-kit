/**
 * Domain types for the Folio screens.
 *
 * The screens read these shapes through `@/lms/queries`. Today the queries
 * return demo data; when the Payload collections land, the queries change and
 * the screens don't.
 */

export type Role = 'instructor' | 'learner'

export type Person = {
  id: string
  name: string
  /** First name, for sentences like "You're enrolled, Maya." */
  firstName: string
  initials: string
}

export type ImageAsset = {
  src: string
  alt: string
  width: number
  height: number
}

export type FileAsset = {
  id: string
  name: string
  pages: number
  /** Worksheet look, used by the document thumbnail. */
  variant: 'v1' | 'v2'
}

export type PublishState = 'draft' | 'published' | 'archived'

export type ItemKind = 'lesson' | 'quiz' | 'assignment'

export type LessonFormat = 'video' | 'reading'

export type OutlineItem = {
  slug: string
  title: string
  kind: ItemKind
  /** Lessons only. */
  format?: LessonFormat
  state: PublishState
  /** A published item with unpublished edits. */
  hasDraft?: boolean
}

export type Module = {
  id: string
  number: string
  title: string
  items: OutlineItem[]
}

export type Course = {
  slug: string
  title: string
  instructorId: string
  summary: string
  outcomes: string[]
  prerequisite: string
  cover?: ImageAsset
  state: 'draft' | 'published'
  /** Lesson the instructor edited last, for "Continue editing". */
  lastEditedLesson?: string
  /** Outline changes waiting to be published. */
  pendingOutlineMoves: number
  modules: Module[]
}

export type LessonBlock =
  | { type: 'text'; id: string; text: string }
  | { type: 'video'; id: string; poster: ImageAsset; durationSeconds: number }
  | { type: 'file'; id: string; fileId: string }

export type ReleaseRule = { type: 'immediately' } | { type: 'after'; lessonSlug: string }

export type Lesson = {
  slug: string
  courseSlug: string
  title: string
  intro: string
  format: LessonFormat
  /** What learners see. */
  published?: { blocks: LessonBlock[]; publishedAt: string }
  /** Unpublished edits, if any. */
  draft?: { blocks: LessonBlock[]; savedAt: string }
  release: ReleaseRule
  completion: 'learner-marks-complete' | 'after-video'
  transcript?: string[]
}

export type RubricCriterion = { id: string; title: string; points: number }

export type AssignmentVersion = {
  number: number
  state: 'published' | 'draft'
  criteria: RubricCriterion[]
}

export type Assignment = {
  slug: string
  courseSlug: string
  title: string
  prompt: string
  requirement: string
  accepts: string
  revisions: 'when-requested' | 'never'
  dueAt: string
  versions: AssignmentVersion[]
}

export type QuizQuestion = {
  id: string
  label: string
  prompt: string
  image?: ImageAsset
  choices: string[]
  correct: number
  explanation: string
}

export type Quiz = {
  slug: string
  courseSlug: string
  title: string
  attemptsAllowed: number
  passMark: number
  showExplanations: boolean
  questions: QuizQuestion[]
}

export type QuizAttempt = {
  quizSlug: string
  learnerId: string
  number: number
  answers: (number | null)[]
  submittedAt?: string
}

export type SubmissionFile = { name: string; image: ImageAsset }

export type Review = {
  reviewerId: string
  at: string
  scores: Record<string, number>
  feedback: string
  outcome: 'revision-requested' | 'graded'
}

export type Attempt = {
  number: number
  file: SubmissionFile
  note?: string
  submittedAt: string
  review?: Review
}

/**
 * Where a learner's work on an assignment stands. Shown in words everywhere,
 * never by color alone.
 */
export type SubmissionStatus =
  | 'not-started'
  | 'draft'
  | 'submitted'
  | 'revision-requested'
  | 'resubmitted'
  | 'graded'
  | 'missing'

export type Submission = {
  id: string
  assignmentSlug: string
  learnerId: string
  status: SubmissionStatus
  /** Unsent work, kept while the learner prepares it. */
  draft?: { file: SubmissionFile; note?: string; savedAt: string }
  attempts: Attempt[]
  /** Individual deadline, when an extension was granted. */
  extendedTo?: string
}

export type Enrollment = {
  learnerId: string
  courseSlug: string
  status: 'enrolled' | 'invited'
}

export type LearnerProgress = {
  learnerId: string
  courseSlug: string
  completed: string[]
  /** Item the learner is on, and the video position if it has one. */
  current?: { slug: string; positionSeconds?: number }
  completedAt?: string
}

export type TeamRole = 'instructor' | 'editor' | 'grader'

export type Permission = 'allowed' | 'requires-instructor' | 'not-allowed'

export type TeamMember = { personId: string; role: TeamRole }

export type Announcement = {
  id: string
  courseSlug: string
  subject: string
  message: string
  audience: 'all-enrolled'
  linkedAssignment?: string
  state: 'draft' | 'posted'
  at: string
}

export type LessonRevision = {
  id: string
  lessonSlug: string
  label: string
  authorId: string
  at: string
  kind: 'draft' | 'published' | 'earlier'
  fileId: string
}

export type GradeEvent = { at: string; label: string; detail: string }
