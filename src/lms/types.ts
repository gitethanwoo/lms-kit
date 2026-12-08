/**
 * Domain types for the Folio screens.
 *
 * The screens read these shapes through `@/lms/queries`, which builds them from
 * the Payload collections. Ids are Payload document ids as strings; courses and
 * their content are addressed by slug in URLs.
 *
 * Dates are ISO strings in UTC. `@/lms/format` shows them in the app's time zone.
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
  url: string
  pages?: number
  /** An image of the first page, when one was uploaded. */
  preview?: ImageAsset
}

export type PublishState = 'draft' | 'published' | 'archived'

export type ItemKind = 'lesson' | 'quiz' | 'assignment'

export type LessonFormat = 'video' | 'reading'

export type OutlineItem = {
  id: string
  slug: string
  title: string
  kind: ItemKind
  /** Lessons only. */
  format?: LessonFormat
  state: PublishState
  /** A published item with unpublished edits. */
  hasDraft?: boolean
  /** Lessons only: the lesson that must be completed first. */
  releaseAfter?: string
}

export type Module = {
  id: string
  number: string
  title: string
  items: OutlineItem[]
}

export type Course = {
  id: string
  slug: string
  title: string
  instructorId: string
  summary: string
  outcomes: string[]
  prerequisite: string
  cover?: ImageAsset
  state: 'draft' | 'published'
  /** Published, with outline or page edits waiting to be published. */
  hasDraft?: boolean
  updatedAt: string
  /** Lesson the instructor edited last, for "Continue editing". */
  lastEditedLesson?: string
  /** Outline changes waiting to be published. */
  pendingOutlineMoves: number
  modules: Module[]
}

/** A lesson video and where it is in processing. `src` is set once it can play. */
export type VideoAsset = {
  id: string
  title: string
  courseSlug: string
  status: 'uploading' | 'processing' | 'ready' | 'failed'
  durationSeconds: number
  poster?: ImageAsset
  /** The HLS manifest. */
  src?: string
  /** WebVTT captions, once they're made. */
  captions?: string
  captionsStatus: 'pending' | 'running' | 'complete' | 'failed' | 'skipped'
  transcript?: string[]
  error?: string
}

export type LessonBlock =
  | { type: 'text'; id: string; text: string }
  | { type: 'video'; id: string; video: VideoAsset; poster?: ImageAsset; durationSeconds: number }
  | { type: 'file'; id: string; fileId: string }

export type ReleaseRule = { type: 'immediately' } | { type: 'after'; lessonSlug: string }

export type Lesson = {
  id: string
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
  archived?: boolean
}

export type RubricCriterion = { id: string; title: string; points: number }

export type AssignmentVersion = {
  number: number
  state: 'published' | 'draft'
  criteria: RubricCriterion[]
}

export type Assignment = {
  id: string
  slug: string
  courseSlug: string
  title: string
  prompt: string
  requirement: string
  accepts: string
  revisions: 'when-requested' | 'never'
  dueAt?: string
  /** The published rubric, then a newer draft if there is one. */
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
  id: string
  slug: string
  courseSlug: string
  title: string
  attemptsAllowed: number
  passMark: number
  showExplanations: boolean
  questions: QuizQuestion[]
}

export type QuizAttempt = {
  id: string
  quizSlug: string
  learnerId: string
  number: number
  answers: (number | null)[]
  submittedAt?: string
}

export type SubmissionFile = { id: string; name: string; image: ImageAsset }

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
  /** Empty until the learner first saves or sends work, or gets an extension. */
  id?: string
  assignmentId: string
  assignmentSlug: string
  courseSlug: string
  learnerId: string
  status: SubmissionStatus
  /** Unsent work, kept while the learner prepares it. */
  draft?: { file: SubmissionFile; note?: string; savedAt: string }
  attempts: Attempt[]
  /** Individual deadline, when an extension was granted. */
  extendedTo?: string
  extensionReason?: string
}

export type Enrollment = {
  id: string
  /** Empty for an invitation to someone who hasn't signed up yet. */
  learnerId?: string
  email?: string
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
  /** The Payload version id. */
  id: string
  lessonSlug: string
  label: string
  authorId?: string
  at: string
  kind: 'draft' | 'published' | 'earlier'
  /** The worksheet this version links to, if any. */
  fileId?: string
  blocks: LessonBlock[]
  intro: string
}

export type GradeEvent = { at: string; label: string; detail: string }

/** Two people saved the same lesson one after the other with different text. */
export type EditConflict = {
  lessonSlug: string
  otherAuthorId: string
  yours: string
  theirs: string
  /** A merged suggestion, when one is available. */
  suggested?: string
  /** The versions compared. */
  yourVersionId: string
  theirVersionId: string
}
