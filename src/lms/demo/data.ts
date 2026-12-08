import type {
  Announcement,
  Assignment,
  Course,
  Enrollment,
  FileAsset,
  ImageAsset,
  Lesson,
  LessonRevision,
  Person,
  Quiz,
  QuizAttempt,
  Submission,
  SubmissionFile,
  TeamMember,
} from '../types'

/**
 * Demo content for the screens: the cast and course from the flow atlas, with
 * the atlas's continuity errors corrected (see the mockups notes).
 *
 * Dates sit in the week the Light study is due: Friday 11 December 2026.
 */

export const images = {
  courseCover: {
    src: '/demo/course-cover.jpg',
    alt: 'Sunlit ochre stairway with a sharp triangular shadow',
    width: 874,
    height: 490,
  },
  lessonStill: {
    src: '/demo/lesson-still.jpg',
    alt: 'Ochre stairway in afternoon sun',
    width: 1436,
    height: 436,
  },
  quizPhotograph: {
    src: '/demo/quiz-photograph.jpg',
    alt: 'Hard sunlight casting a crisp shadow on an ochre wall',
    width: 753,
    height: 495,
  },
  firstSubmission: {
    src: '/demo/first-submission.jpg',
    alt: 'A pedestrian climbing ochre steps, half in shadow',
    width: 666,
    height: 392,
  },
  revisedSubmission: {
    src: '/demo/revised-submission.jpg',
    alt: 'A pedestrian standing inside a wedge of sunlight beside ochre steps',
    width: 669,
    height: 392,
  },
} satisfies Record<string, ImageAsset>

export const people: Person[] = [
  { id: 'nora-ellis', name: 'Nora Ellis', firstName: 'Nora', initials: 'NE' },
  { id: 'jules-park', name: 'Jules Park', firstName: 'Jules', initials: 'JP' },
  { id: 'theo-lane', name: 'Theo Lane', firstName: 'Theo', initials: 'TL' },
  { id: 'maya-chen', name: 'Maya Chen', firstName: 'Maya', initials: 'MC' },
  { id: 'alex-rivera', name: 'Alex Rivera', firstName: 'Alex', initials: 'AR' },
  { id: 'sam-patel', name: 'Sam Patel', firstName: 'Sam', initials: 'SP' },
]

/** Demo personas shown in the account control. */
export const personas = { instructor: 'nora-ellis', learner: 'maya-chen' } as const

export const files: FileAsset[] = [
  { id: 'light-journal', name: 'Light journal.pdf', pages: 2, variant: 'v1' },
  { id: 'light-journal-v2', name: 'Light journal v2.pdf', pages: 3, variant: 'v2' },
]

export const courses: Course[] = [
  {
    slug: 'photographic-eye',
    title: 'The Photographic Eye',
    instructorId: 'nora-ellis',
    summary: 'Read light, shape a frame, and tell a story with one photograph.',
    outcomes: ['Find the boundary between light and shadow', 'Build a deliberate composition'],
    prerequisite: 'Bring any camera, including a phone.',
    cover: images.courseCover,
    state: 'published',
    lastEditedLesson: 'finding-light',
    pendingOutlineMoves: 1,
    modules: [
      {
        id: 'learning-to-see',
        number: '01',
        title: 'Learning to see',
        items: [
          {
            slug: 'getting-started',
            title: 'Getting started',
            kind: 'lesson',
            format: 'reading',
            state: 'published',
          },
          {
            slug: 'finding-light',
            title: 'Finding light',
            kind: 'lesson',
            format: 'video',
            state: 'published',
            hasDraft: true,
          },
          { slug: 'reading-light', title: 'Reading light', kind: 'quiz', state: 'published' },
          {
            slug: 'working-with-shadow',
            title: 'Working with shadow',
            kind: 'lesson',
            format: 'reading',
            state: 'published',
          },
          { slug: 'light-study', title: 'Light study', kind: 'assignment', state: 'published' },
        ],
      },
      {
        id: 'composition',
        number: '02',
        title: 'Composition',
        items: [
          {
            slug: 'framing-a-scene',
            title: 'Framing a scene',
            kind: 'lesson',
            format: 'reading',
            state: 'draft',
          },
        ],
      },
    ],
  },
  {
    slug: 'everyday-objects',
    title: 'Everyday Objects',
    instructorId: 'nora-ellis',
    summary: 'Find a photograph in the things you see every day.',
    outcomes: [],
    prerequisite: 'Bring any camera, including a phone.',
    state: 'draft',
    pendingOutlineMoves: 0,
    modules: [{ id: 'module-1', number: '01', title: 'Untitled module', items: [] }],
  },
]

const findingLightVideo = {
  type: 'video' as const,
  id: 'finding-light-video',
  poster: images.lessonStill,
  durationSeconds: 272,
}

export const lessons: Lesson[] = [
  {
    slug: 'getting-started',
    courseSlug: 'photographic-eye',
    title: 'Getting started',
    intro: 'Meet Nora and prepare your camera.',
    format: 'reading',
    published: {
      publishedAt: '2026-11-30T09:00:00',
      blocks: [
        {
          type: 'text',
          id: 'gs-1',
          text: 'This course asks you to slow down and look. Any camera works, including the one on your phone.',
        },
        {
          type: 'text',
          id: 'gs-2',
          text: 'Before the next lesson, find a wall near you that gets direct sun in the afternoon.',
        },
      ],
    },
    release: { type: 'immediately' },
    completion: 'learner-marks-complete',
  },
  {
    slug: 'finding-light',
    courseSlug: 'photographic-eye',
    title: 'Finding light',
    intro: 'Follow the edge where sunlight meets shade.',
    format: 'video',
    published: {
      publishedAt: '2026-12-01T10:03:00',
      blocks: [
        { type: 'text', id: 'fl-1', text: 'Follow the edge where sunlight meets shade.' },
        findingLightVideo,
        { type: 'file', id: 'fl-file', fileId: 'light-journal' },
      ],
    },
    draft: {
      savedAt: '2026-12-09T16:12:00',
      blocks: [
        { type: 'text', id: 'fl-1', text: 'Follow the edge where sunlight meets shade.' },
        findingLightVideo,
        { type: 'file', id: 'fl-file', fileId: 'light-journal-v2' },
      ],
    },
    release: { type: 'immediately' },
    completion: 'learner-marks-complete',
    transcript: [
      'Late afternoon is the easiest time to see light. The sun is low, and every wall has an edge.',
      'Walk until you find the line where the sunlight stops. Stand on it.',
      'Notice how the stone changes colour across that line. That change is what your camera records.',
    ],
  },
  {
    slug: 'working-with-shadow',
    courseSlug: 'photographic-eye',
    title: 'Working with shadow',
    intro: 'Read the shapes a shadow makes.',
    format: 'reading',
    published: {
      publishedAt: '2026-12-01T10:03:00',
      blocks: [
        {
          type: 'text',
          id: 'ws-1',
          text: 'A shadow is a second subject. Its shape can lead the eye as strongly as the light.',
        },
        { type: 'file', id: 'ws-file', fileId: 'light-journal' },
      ],
    },
    release: { type: 'after', lessonSlug: 'finding-light' },
    completion: 'learner-marks-complete',
  },
  {
    slug: 'framing-a-scene',
    courseSlug: 'photographic-eye',
    title: 'Framing a scene',
    intro: 'Choose what stays in the frame.',
    format: 'reading',
    draft: {
      savedAt: '2026-12-08T11:30:00',
      blocks: [{ type: 'text', id: 'fs-1', text: 'Choose what stays in the frame.' }],
    },
    release: { type: 'after', lessonSlug: 'working-with-shadow' },
    completion: 'learner-marks-complete',
  },
]

export const assignments: Assignment[] = [
  {
    slug: 'light-study',
    courseSlug: 'photographic-eye',
    title: 'Light study',
    prompt: 'Photograph a figure crossing the boundary between light and shadow.',
    requirement: 'One photograph',
    accepts: 'JPG or PNG',
    revisions: 'when-requested',
    dueAt: '2026-12-11T17:00:00',
    versions: [
      {
        number: 1,
        state: 'published',
        criteria: [
          { id: 'use-of-light', title: 'Use of light', points: 5 },
          { id: 'composition', title: 'Composition', points: 5 },
        ],
      },
      {
        number: 2,
        state: 'draft',
        criteria: [
          { id: 'use-of-light', title: 'Use of light', points: 5 },
          { id: 'composition', title: 'Composition', points: 5 },
          { id: 'timing', title: 'Timing', points: 5 },
        ],
      },
    ],
  },
]

export const quizzes: Quiz[] = [
  {
    slug: 'reading-light',
    courseSlug: 'photographic-eye',
    title: 'Reading light',
    attemptsAllowed: 2,
    passMark: 2,
    showExplanations: true,
    questions: [
      {
        id: 'light-direction',
        label: 'Light direction',
        prompt: 'Where is the light coming from in this photograph?',
        image: images.lessonStill,
        choices: ['From the upper left', 'From behind the camera', 'From below'],
        correct: 0,
        explanation: 'The shadow falls down and to the right, away from the light.',
      },
      {
        id: 'hard-light',
        label: 'Hard light',
        prompt: 'What suggests a hard light source?',
        image: images.quizPhotograph,
        choices: ['A sharply defined shadow', 'Even brightness', 'Soft transitions'],
        correct: 0,
        explanation: 'Hard light creates a sharply defined shadow edge.',
      },
      {
        id: 'soft-light',
        label: 'Soft light',
        prompt: 'Which scene has the softest light?',
        choices: ['An overcast street', 'Noon sun on a wall', 'A bare bulb at night'],
        correct: 0,
        explanation: 'Cloud cover spreads the light and softens shadow edges.',
      },
    ],
  },
]

export const enrollments: Enrollment[] = [
  { learnerId: 'maya-chen', courseSlug: 'photographic-eye', status: 'enrolled' },
  { learnerId: 'alex-rivera', courseSlug: 'photographic-eye', status: 'enrolled' },
  { learnerId: 'sam-patel', courseSlug: 'photographic-eye', status: 'enrolled' },
]

export const team: Record<string, TeamMember[]> = {
  'photographic-eye': [
    { personId: 'nora-ellis', role: 'instructor' },
    { personId: 'jules-park', role: 'editor' },
    { personId: 'theo-lane', role: 'grader' },
  ],
}

export const submissionFiles = {
  first: { name: 'Afternoon steps.jpg', image: images.firstSubmission },
  revised: { name: 'Afternoon steps v2.jpg', image: images.revisedSubmission },
  sam: { name: 'Market corner.jpg', image: images.quizPhotograph },
} satisfies Record<string, SubmissionFile>

/** Learners whose work doesn't change across the demo timeline. */
export const otherSubmissions: Submission[] = [
  {
    id: 'light-study-sam-patel',
    assignmentSlug: 'light-study',
    learnerId: 'sam-patel',
    status: 'submitted',
    attempts: [{ number: 1, file: submissionFiles.sam, submittedAt: '2026-12-09T16:05:00' }],
  },
  {
    id: 'light-study-alex-rivera',
    assignmentSlug: 'light-study',
    learnerId: 'alex-rivera',
    status: 'missing',
    attempts: [],
  },
]

export const otherQuizAttempts: QuizAttempt[] = [
  {
    quizSlug: 'reading-light',
    learnerId: 'sam-patel',
    number: 1,
    answers: [0, 0, 0],
    submittedAt: '2026-12-08T13:20:00',
  },
  {
    quizSlug: 'reading-light',
    learnerId: 'alex-rivera',
    number: 1,
    answers: [1, 1, 2],
    submittedAt: '2026-12-08T19:45:00',
  },
]

export const announcements: Announcement[] = [
  {
    id: 'welcome',
    courseSlug: 'photographic-eye',
    subject: 'Welcome to The Photographic Eye',
    message: 'Start with Getting started, then find a wall that gets afternoon sun.',
    audience: 'all-enrolled',
    state: 'posted',
    at: '2026-12-01T09:00:00',
  },
  {
    id: 'light-study-open',
    courseSlug: 'photographic-eye',
    subject: 'Light study is open',
    message:
      'Light study is now open. Submit one photograph by Friday at 5:00 PM. Open the assignment to read the rubric.',
    audience: 'all-enrolled',
    linkedAssignment: 'light-study',
    state: 'draft',
    at: '2026-12-07T15:10:00',
  },
]

export const lessonRevisions: LessonRevision[] = [
  {
    id: 'fl-draft',
    lessonSlug: 'finding-light',
    label: 'Draft · worksheet replaced',
    authorId: 'nora-ellis',
    at: '2026-12-09T16:12:00',
    kind: 'draft',
    fileId: 'light-journal-v2',
  },
  {
    id: 'fl-published',
    lessonSlug: 'finding-light',
    label: 'Published version',
    authorId: 'nora-ellis',
    at: '2026-12-01T10:03:00',
    kind: 'published',
    fileId: 'light-journal',
  },
  {
    id: 'fl-worksheet',
    lessonSlug: 'finding-light',
    label: 'Worksheet update',
    authorId: 'nora-ellis',
    at: '2026-11-24T14:40:00',
    kind: 'earlier',
    fileId: 'light-journal',
  },
  {
    id: 'fl-first',
    lessonSlug: 'finding-light',
    label: 'First draft',
    authorId: 'nora-ellis',
    at: '2026-11-20T09:15:00',
    kind: 'earlier',
    fileId: 'light-journal',
  },
]

/** Overlapping edit on Finding light (resolve conflict screen). */
export const editConflict = {
  lessonSlug: 'finding-light',
  otherAuthorId: 'jules-park',
  yours: 'Follow the edge where sunlight meets shade.',
  theirs: 'Trace the boundary between the lit wall and the steps.',
  suggested: 'Trace the edge where sunlight meets the steps.',
}

/** Alex's extension, once granted. */
export const alexExtension = {
  learnerId: 'alex-rivera',
  assignmentSlug: 'light-study',
  until: '2026-12-14T17:00:00',
  reason: 'Additional time for the photo shoot.',
}
