import type { Where } from 'payload'

import type { Enrollment as EnrollmentDoc, Submission as SubmissionDoc } from '@/payload-types'

import { dbId, lms, refId } from '../payload'
import {
  collectionOf,
  findAssignment,
  findCourse,
  findLesson,
  findQuiz,
  learnerItems,
  lockReason,
  outlineItems,
  type PlacedItem,
} from '../queries'
import type { Course, ItemKind, LearnerProgress, OutlineItem } from '../types'
import { Forbidden, type Viewer } from '../viewer'
import { as, Invalid, itemRef, payloadFile, recordCompletion } from './shared'

/**
 * Learner writes: enrolling, progress through a course, quiz attempts and
 * assignment submissions. Every command takes the signed-in viewer, checks
 * they are enrolled in the published course, and writes as them. See
 * `./shared` for the pattern.
 */

const trusted = { overrideAccess: true } as const

type Ref = { relationTo: string; value: number | { id: number } }

const refKey = (ref: Ref) => `${ref.relationTo}:${refId(ref.value)}`
const itemKey = (item: Pick<OutlineItem, 'kind' | 'id'>) => `${collectionOf[item.kind]}:${item.id}`

// Enrollment

async function enrollmentOf(viewer: Viewer, course: Course) {
  const payload = await lms()
  const { docs } = await payload.find({
    collection: 'enrollments',
    where: {
      course: { equals: dbId(course.id) },
      learner: { equals: viewer.user.id },
      status: { equals: 'enrolled' },
    },
    depth: 0,
    limit: 1,
    ...trusted,
  })
  return docs[0]
}

/** The published course and the viewer's enrollment in it, or an error in words. */
async function enrolledIn(viewer: Viewer, courseSlug: string) {
  const course = await findCourse(courseSlug, { view: 'learning' })
  if (!course) throw new Invalid('This course isn’t available.')
  const enrollment = await enrollmentOf(viewer, course)
  if (!enrollment) throw new Forbidden('You’re not enrolled in this course.')
  return { course, enrollment }
}

function progressOf(course: Course, enrollment: EnrollmentDoc): LearnerProgress {
  const done = new Set((enrollment.completed ?? []).map(refKey))
  return {
    learnerId: refId(enrollment.learner) ?? '',
    courseSlug: course.slug,
    completed: outlineItems(course)
      .filter((item) => done.has(itemKey(item)))
      .map((item) => item.slug),
  }
}

/** A published item of this kind that the learner can open now. */
function openItem(
  course: Course,
  enrollment: EnrollmentDoc,
  kind: ItemKind,
  slug: string,
): PlacedItem {
  const item = learnerItems(course).find(
    (candidate) => candidate.kind === kind && candidate.slug === slug,
  )
  if (!item) throw new Invalid(`This ${kind} isn’t available.`)
  const locked = lockReason(course, item, progressOf(course, enrollment))
  if (locked) throw new Invalid(locked)
  return item
}

/**
 * Enrolls the viewer in a published course, starting at its first item. An
 * invitation to them (by account or email) becomes the enrollment.
 */
export async function enroll(viewer: Viewer, courseSlug: string) {
  const course = await findCourse(courseSlug, { view: 'learning' })
  if (!course) throw new Invalid('This course isn’t open for enrollment.')
  const payload = await lms()
  const email = viewer.user.email
  const mine: Where[] = [{ learner: { equals: viewer.user.id } }]
  if (email) mine.push({ email: { in: [...new Set([email, email.toLowerCase()])] } })
  const { docs } = await payload.find({
    collection: 'enrollments',
    where: { and: [{ course: { equals: dbId(course.id) } }, { or: mine }] },
    depth: 0,
    limit: 0,
    pagination: false,
    ...trusted,
  })
  const own = docs.find((doc) => refId(doc.learner) === String(viewer.user.id))
  if (own?.status === 'enrolled') return { invited: false }
  const invitation = own ?? docs.find((doc) => doc.status === 'invited' && !refId(doc.learner))

  const first = learnerItems(course)[0]
  const current = { item: first ? itemRef(first.kind, first.id) : null, positionSeconds: null }

  if (invitation) {
    await payload.update({
      collection: 'enrollments',
      id: invitation.id,
      data: {
        status: 'enrolled',
        learner: viewer.user.id,
        current: invitation.current?.item ? undefined : current,
      },
      ...as(viewer),
    })
    return { invited: invitation.status === 'invited' }
  }

  await payload.create({
    collection: 'enrollments',
    data: {
      course: dbId(course.id),
      learner: viewer.user.id,
      email: email || undefined,
      status: 'enrolled',
      current,
    },
    ...as(viewer),
  })
  return { invited: false }
}

const completeItem = (
  viewer: Viewer,
  course: Course,
  enrollment: EnrollmentDoc,
  item: PlacedItem,
) => recordCompletion(viewer, course, enrollment, item, { moveOn: true })

// Lessons

export async function completeLesson(viewer: Viewer, courseSlug: string, lessonSlug: string) {
  const { course, enrollment } = await enrolledIn(viewer, courseSlug)
  const item = openItem(course, enrollment, 'lesson', lessonSlug)
  return completeItem(viewer, course, enrollment, item)
}

/** Remembers where the learner is in a lesson's video. */
export async function saveVideoPosition(
  viewer: Viewer,
  courseSlug: string,
  lessonSlug: string,
  seconds: number,
) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new Invalid('That isn’t a video position.')
  }
  const { course, enrollment } = await enrolledIn(viewer, courseSlug)
  const item = openItem(course, enrollment, 'lesson', lessonSlug)
  if (progressOf(course, enrollment).completed.includes(item.slug)) return { saved: false }
  const lesson = await findLesson(course.slug, lessonSlug, { view: 'learning' })
  const video = lesson?.published?.blocks.find((block) => block.type === 'video')
  if (!video || video.type !== 'video') throw new Invalid('This lesson has no video.')

  const payload = await lms()
  await payload.update({
    collection: 'enrollments',
    id: enrollment.id,
    data: {
      current: {
        item: itemRef('lesson', item.id),
        positionSeconds: Math.min(Math.floor(seconds), video.durationSeconds),
      },
    },
    ...as(viewer),
  })
  return { saved: true }
}

// Quizzes

async function quizFor(viewer: Viewer, courseSlug: string, quizSlug: string) {
  const { course, enrollment } = await enrolledIn(viewer, courseSlug)
  const item = openItem(course, enrollment, 'quiz', quizSlug)
  const quiz = await findQuiz(course.slug, quizSlug, { view: 'learning' })
  if (!quiz) throw new Invalid('This quiz isn’t available.')
  const payload = await lms()
  const { docs: attempts } = await payload.find({
    collection: 'quiz-attempts',
    where: { quiz: { equals: dbId(quiz.id) }, learner: { equals: viewer.user.id } },
    sort: 'number',
    depth: 0,
    limit: 0,
    pagination: false,
    ...trusted,
  })
  const last = attempts[attempts.length - 1]
  const inProgress = last && !last.submittedAt ? last : undefined
  return { course, enrollment, item, quiz, attempts, inProgress }
}

function storedAnswers(value: unknown, length: number): (number | null)[] {
  const answers = Array.isArray(value) ? value : []
  return Array.from({ length }, (_, index) =>
    Number.isInteger(answers[index]) ? (answers[index] as number) : null,
  )
}

/** Saves one answer into the attempt in progress, starting the next attempt if none is. */
export async function answerQuestion(
  viewer: Viewer,
  courseSlug: string,
  quizSlug: string,
  question: number,
  choice: number | null,
) {
  const { quiz, attempts, inProgress } = await quizFor(viewer, courseSlug, quizSlug)
  const asked = quiz.questions[question]
  if (!Number.isInteger(question) || !asked) {
    throw new Invalid('That question isn’t in this quiz.')
  }
  const valid =
    choice === null || (Number.isInteger(choice) && choice >= 0 && choice < asked.choices.length)
  if (!valid) {
    throw new Invalid('That answer isn’t one of the choices.')
  }

  const payload = await lms()
  if (inProgress) {
    const answers = storedAnswers(inProgress.answers, quiz.questions.length)
    answers[question] = choice
    await payload.update({
      collection: 'quiz-attempts',
      id: inProgress.id,
      data: { answers },
      ...as(viewer),
    })
    return { attemptNumber: inProgress.number }
  }

  if (attempts.length >= quiz.attemptsAllowed) throw new Invalid('No attempts remain.')
  const answers = storedAnswers([], quiz.questions.length)
  answers[question] = choice
  const number = (attempts[attempts.length - 1]?.number ?? 0) + 1
  await payload.create({
    collection: 'quiz-attempts',
    data: { quiz: dbId(quiz.id), learner: viewer.user.id, number, answers },
    ...as(viewer),
  })
  return { attemptNumber: number }
}

/** Hands in the attempt in progress with these answers, grades it, and completes the quiz. */
export async function submitQuiz(
  viewer: Viewer,
  courseSlug: string,
  quizSlug: string,
  answers: unknown,
) {
  const { course, enrollment, item, quiz, attempts, inProgress } = await quizFor(
    viewer,
    courseSlug,
    quizSlug,
  )
  if (
    !Array.isArray(answers) ||
    answers.length !== quiz.questions.length ||
    !answers.every(
      (answer, index) =>
        Number.isInteger(answer) && answer >= 0 && answer < quiz.questions[index].choices.length,
    )
  ) {
    throw new Invalid('Answer every question before you submit.')
  }
  const final = answers as number[]
  const submittedAt = new Date().toISOString()

  const payload = await lms()
  if (inProgress) {
    await payload.update({
      collection: 'quiz-attempts',
      id: inProgress.id,
      data: { answers: final, submittedAt },
      ...as(viewer),
    })
  } else {
    if (attempts.length >= quiz.attemptsAllowed) throw new Invalid('No attempts remain.')
    await payload.create({
      collection: 'quiz-attempts',
      data: {
        quiz: dbId(quiz.id),
        learner: viewer.user.id,
        number: (attempts[attempts.length - 1]?.number ?? 0) + 1,
        answers: final,
        submittedAt,
      },
      ...as(viewer),
    })
  }

  const correct = quiz.questions.filter((question, index) => final[index] === question.correct)
  await completeItem(viewer, course, enrollment, item)
  return { correct: correct.length, total: quiz.questions.length }
}

// Assignments

const acceptedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic']
const maxPhotoBytes = 20 * 1024 * 1024
const maxNoteLength = 2000

async function assignmentFor(viewer: Viewer, courseSlug: string, assignmentSlug: string) {
  const { course, enrollment } = await enrolledIn(viewer, courseSlug)
  openItem(course, enrollment, 'assignment', assignmentSlug)
  const assignment = await findAssignment(course.slug, assignmentSlug, { view: 'learning' })
  if (!assignment) throw new Invalid('This assignment isn’t available.')
  const payload = await lms()
  const { docs } = await payload.find({
    collection: 'submissions',
    where: { assignment: { equals: dbId(assignment.id) }, learner: { equals: viewer.user.id } },
    depth: 0,
    limit: 1,
    ...trusted,
  })
  const submission: SubmissionDoc | undefined = docs[0]
  const status = submission?.status ?? 'not-started'
  const open =
    status === 'not-started' ||
    status === 'draft' ||
    (status === 'revision-requested' && assignment.revisions === 'when-requested')
  if (!open) {
    throw new Invalid(
      status === 'revision-requested'
        ? 'This assignment doesn’t take revisions.'
        : 'Your work has been sent. You can’t change it now.',
    )
  }
  return { course, assignment, submission }
}

function cleanNote(note: unknown) {
  if (typeof note !== 'string') return undefined
  const trimmed = note.trim()
  if (trimmed.length > maxNoteLength) {
    throw new Invalid(`Keep your note under ${maxNoteLength} characters.`)
  }
  return trimmed
}

async function uploadPhoto(viewer: Viewer, file: File, alt: string) {
  if (!acceptedPhotoTypes.includes(file.type)) {
    throw new Invalid('Choose a JPG, PNG, WebP or HEIC photograph.')
  }
  if (file.size === 0) throw new Invalid('That file is empty. Choose another photograph.')
  if (file.size > maxPhotoBytes) throw new Invalid('Choose a photograph under 20 MB.')
  const payload = await lms()
  const doc = await payload.create({
    collection: 'submission-files',
    data: { alt },
    file: await payloadFile(file),
    ...as(viewer),
  })
  return doc.id
}

type Work = { file?: File | null; note?: unknown }

/**
 * Keeps unsent work: a new photograph (or the one already in the draft) and a
 * note. A revision request stays the status while the learner revises.
 */
export async function saveSubmissionDraft(
  viewer: Viewer,
  courseSlug: string,
  assignmentSlug: string,
  work: Work,
) {
  const { assignment, submission } = await assignmentFor(viewer, courseSlug, assignmentSlug)
  const note = cleanNote(work.note) ?? submission?.draft?.note ?? null
  const file = work.file
    ? await uploadPhoto(viewer, work.file, `${assignment.title} by ${viewer.person.name}`)
    : Number(refId(submission?.draft?.file)) || undefined
  if (!file) throw new Invalid('Choose a photograph first.')

  const savedAt = new Date().toISOString()
  const draft = { file, note: note || null, savedAt }
  const payload = await lms()
  if (submission) {
    await payload.update({
      collection: 'submissions',
      id: submission.id,
      data: { draft, status: submission.attempts?.length ? submission.status : 'draft' },
      ...as(viewer),
    })
  } else {
    await payload.create({
      collection: 'submissions',
      data: {
        assignment: dbId(assignment.id),
        learner: viewer.user.id,
        status: 'draft',
        draft,
      },
      ...as(viewer),
    })
  }
  return { savedAt }
}

/**
 * Sends the learner's work as a new attempt: a new photograph or the draft's.
 * Earlier attempts, and their reviews, stay as they were.
 */
export async function submitAssignment(
  viewer: Viewer,
  courseSlug: string,
  assignmentSlug: string,
  work: Work,
) {
  const { assignment, submission } = await assignmentFor(viewer, courseSlug, assignmentSlug)
  const note = cleanNote(work.note) ?? submission?.draft?.note ?? null
  const file = work.file
    ? await uploadPhoto(viewer, work.file, `${assignment.title} by ${viewer.person.name}`)
    : Number(refId(submission?.draft?.file)) || undefined
  if (!file) throw new Invalid('Choose a photograph to submit.')

  const earlier = submission?.attempts ?? []
  const number = earlier.reduce((max, attempt) => Math.max(max, attempt.number), 0) + 1
  const data = {
    status: earlier.length ? ('resubmitted' as const) : ('submitted' as const),
    attempts: [
      ...earlier,
      { number, file, note: note || null, submittedAt: new Date().toISOString() },
    ],
    draft: { file: null, note: null, savedAt: null },
  }

  const payload = await lms()
  if (submission) {
    await payload.update({ collection: 'submissions', id: submission.id, data, ...as(viewer) })
  } else {
    await payload.create({
      collection: 'submissions',
      data: { assignment: dbId(assignment.id), learner: viewer.user.id, ...data },
      ...as(viewer),
    })
  }
  return { attemptNumber: number }
}
