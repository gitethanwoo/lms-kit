'use server'

import { redirect, unstable_rethrow } from 'next/navigation'

import {
  answerQuestion,
  completeLesson,
  enroll,
  saveSubmissionDraft,
  saveVideoPosition,
  submitAssignment,
  submitQuiz,
} from '@/lms/commands/learning'
import { Invalid } from '@/lms/commands/shared'
import { revalidateCourse } from '@/lms/commands/shared'
import { Forbidden, getViewer } from '@/lms/viewer'

import { itemHref } from './course-data'

/**
 * Learner actions. Each one reads the learner from the session, never from the
 * form; the commands check enrollment and validate what was sent.
 */

export type ActionResult = { error?: string; savedAt?: string }

function slug(value: unknown) {
  if (typeof value !== 'string' || !/^[a-z0-9-]{1,120}$/.test(value)) {
    throw new Invalid('That page doesn’t exist.')
  }
  return value
}

function messageOf(error: unknown) {
  unstable_rethrow(error)
  if (error instanceof Invalid || error instanceof Forbidden) return error.message
  console.error(error)
  return 'Something went wrong. Try again.'
}

async function signedIn(returnTo: string) {
  const viewer = await getViewer()
  if (!viewer) redirect(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`)
  return viewer
}

function fileFrom(formData: FormData) {
  const file = formData.get('file')
  return file instanceof File && file.size > 0 ? file : undefined
}

/** Join a course, then open it with a welcome. */
export async function enrollAction(courseSlug: string): Promise<ActionResult> {
  let invited: boolean
  try {
    const course = slug(courseSlug)
    const viewer = await signedIn(`/discover/${course}`)
    ;({ invited } = await enroll(viewer, course))
  } catch (error) {
    return { error: messageOf(error) }
  }
  revalidateCourse(courseSlug)
  redirect(`/learning/${courseSlug}?welcome=${invited ? 'invited' : '1'}`)
}

/**
 * Mark a lesson complete and go to what comes next. With `stay` (a video that
 * completes its lesson when it ends) the learner stays on the lesson.
 */
export async function completeLessonAction(
  courseSlug: string,
  lessonSlug: string,
  { stay = false }: { stay?: boolean } = {},
): Promise<ActionResult> {
  let next: Awaited<ReturnType<typeof completeLesson>>['next']
  try {
    const viewer = await signedIn(`/learning/${slug(courseSlug)}/lessons/${slug(lessonSlug)}`)
    ;({ next } = await completeLesson(viewer, courseSlug, lessonSlug))
  } catch (error) {
    return { error: messageOf(error) }
  }
  revalidateCourse(courseSlug)
  if (stay) return {}
  redirect(next ? itemHref(courseSlug, next) : `/learning/${courseSlug}`)
}

/** Remember the video position. Quiet: the page doesn't change. */
export async function saveVideoPositionAction(
  courseSlug: string,
  lessonSlug: string,
  seconds: number,
): Promise<ActionResult> {
  try {
    const viewer = await getViewer()
    if (!viewer) return { error: 'Sign in to keep your place.' }
    await saveVideoPosition(viewer, slug(courseSlug), slug(lessonSlug), Number(seconds))
    return {}
  } catch (error) {
    return { error: messageOf(error) }
  }
}

/** Save one quiz answer as the learner chooses it. */
export async function answerQuestionAction(
  courseSlug: string,
  quizSlug: string,
  question: number,
  choice: number | null,
): Promise<ActionResult> {
  try {
    const viewer = await getViewer()
    if (!viewer) return { error: 'Sign in again to save your answers.' }
    await answerQuestion(
      viewer,
      slug(courseSlug),
      slug(quizSlug),
      Number(question),
      choice === null ? null : Number(choice),
    )
    return { savedAt: new Date().toISOString() }
  } catch (error) {
    return { error: messageOf(error) }
  }
}

/** Hand in the quiz and show the results. */
export async function submitQuizAction(
  courseSlug: string,
  quizSlug: string,
  answers: (number | null)[],
): Promise<ActionResult> {
  try {
    const viewer = await signedIn(`/learning/${slug(courseSlug)}/quizzes/${slug(quizSlug)}`)
    await submitQuiz(viewer, courseSlug, quizSlug, answers)
  } catch (error) {
    return { error: messageOf(error) }
  }
  revalidateCourse(courseSlug)
  redirect(`/learning/${courseSlug}/quizzes/${quizSlug}/results`)
}

/** Keep a draft: `file` (a new photograph, optional) and `note`. */
export async function saveDraftAction(
  courseSlug: string,
  assignmentSlug: string,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const viewer = await getViewer()
    if (!viewer) return { error: 'Sign in again to save your draft.' }
    const { savedAt } = await saveSubmissionDraft(viewer, slug(courseSlug), slug(assignmentSlug), {
      file: fileFrom(formData),
      note: formData.get('note') ?? undefined,
    })
    revalidateCourse(courseSlug)
    return { savedAt }
  } catch (error) {
    return { error: messageOf(error) }
  }
}

/** Send the work (a new photograph or the draft's), then show the receipt. */
export async function submitAssignmentAction(
  courseSlug: string,
  assignmentSlug: string,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const viewer = await signedIn(
      `/learning/${slug(courseSlug)}/assignments/${slug(assignmentSlug)}`,
    )
    await submitAssignment(viewer, courseSlug, assignmentSlug, {
      file: fileFrom(formData),
      note: formData.get('note') ?? undefined,
    })
  } catch (error) {
    return { error: messageOf(error) }
  }
  revalidateCourse(courseSlug)
  redirect(`/learning/${courseSlug}/assignments/${assignmentSlug}?sent=1`)
}
