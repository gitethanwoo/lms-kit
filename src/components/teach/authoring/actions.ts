'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import {
  addOutlineItem,
  createCourse,
  publishAssignment,
  publishLesson,
  replaceLessonFile,
  resolveLessonConflict,
  restoreLessonVersion,
  rubricChangeAffectsWork,
  saveAccessRules,
  saveAssignment,
  saveCoursePage,
  saveLessonDraft,
  saveOutline,
  saveQuiz,
  setLessonArchived,
  type AccessRuleInput,
  type AssignmentInput,
  type LessonBlockInput,
  type OutlineInput,
  type QuizInput,
} from '@/lms/commands/authoring'
import { createVideoUpload, finishVideoUpload } from '@/lms/commands/media'
import { Invalid } from '@/lms/commands/shared'
import { findVideo } from '@/lms/queries'
import { revalidateCourse } from '@/lms/commands/shared'
import type { ItemKind, VideoAsset } from '@/lms/types'
import { can, Forbidden, getViewer, type Viewer } from '@/lms/viewer'
import { zonedToUtc } from '@/lms/time'

import type { ActionState } from './action-state'

/**
 * Server actions for the authoring screens. Each one reads the form, hands the
 * change to a command in `@/lms/commands/authoring` (which checks what the
 * viewer may do), then revalidates the course and moves on or reports back.
 */

// Form reading

function text(form: FormData, name: string) {
  const value = form.get(name)
  return typeof value === 'string' ? value : ''
}

function json<T>(form: FormData, name: string): T {
  try {
    return JSON.parse(text(form, name)) as T
  } catch {
    throw new Invalid('The form was incomplete. Reload the page and try again.')
  }
}

/** Uploaded files whose field names start with `prefix`, keyed by the rest of the name. */
function uploads(form: FormData, prefix: string) {
  const files = new Map<string, File>()
  for (const [name, value] of form.entries()) {
    if (name.startsWith(prefix) && value instanceof File && value.size > 0) {
      files.set(name.slice(prefix.length), value)
    }
  }
  return files
}

function slug(form: FormData, name: string) {
  const value = text(form, name)
  if (!/^[\w-]+$/.test(value)) {
    throw new Invalid('The form was incomplete. Reload the page and try again.')
  }
  return value
}

// Running a command

function messageFor(error: unknown) {
  if (error instanceof Forbidden || error instanceof Invalid) return error.message
  if (error instanceof Error && error.name === 'ValidationError') {
    type FieldError = { message?: string; path?: string }
    const { data } = error as Error & { data?: { errors?: FieldError[] } }
    const fields = data?.errors ?? []
    // A rejected upload says why, for example "Invalid PDF file."
    const file = fields.find(({ path }) => path === 'file')
    if (file?.message) return `That file couldn’t be used. ${file.message}`
    const names = fields.flatMap(({ path }) => (path ? [path.split('.').pop() as string] : []))
    return names.length
      ? `Some required fields are empty: ${[...new Set(names)].join(', ')}.`
      : 'Some required fields are empty.'
  }
  console.error(error)
  return 'That didn’t save. Try again in a moment.'
}

/** Runs `fn` as the signed-in viewer; failures come back as an error to show. */
async function attempt(fn: (viewer: Viewer) => Promise<void>): Promise<ActionState | undefined> {
  try {
    const viewer = await getViewer()
    if (!viewer) throw new Forbidden('Your session ended. Sign in again to save your changes.')
    await fn(viewer)
    return undefined
  } catch (error) {
    return { error: messageFor(error) }
  }
}

function lessonPath(courseSlug: string, lessonSlug: string) {
  return `/teach/courses/${courseSlug}/lessons/${lessonSlug}`
}

// Courses

export async function createCourseAction(_: ActionState, form: FormData): Promise<ActionState> {
  let created = ''
  const failed = await attempt(async (viewer) => {
    const copyFrom = text(form, 'start') === 'duplicate' ? slug(form, 'source') : undefined
    created = (await createCourse(viewer, { title: text(form, 'title'), copyFrom })).slug
  })
  if (failed) return failed
  revalidatePath('/teach', 'layout')
  redirect(`/teach/courses/${created}/outline`)
}

export async function saveOutlineAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const publish = text(form, 'intent') === 'publish'
  const failed = await attempt(async (viewer) => {
    const outline = json<OutlineInput>(form, 'outline')
    await saveOutline(viewer, slug(form, 'course'), outline, { publish })
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  return {
    message: publish ? 'Course published. Learners see this outline.' : 'Outline saved as a draft.',
  }
}

export async function addOutlineItemAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const title = text(form, 'title').trim()
  const kind = text(form, 'kind') as ItemKind
  const failed = await attempt(async (viewer) => {
    await addOutlineItem(viewer, slug(form, 'course'), json<OutlineInput>(form, 'outline'), {
      module: Number(text(form, 'module')),
      kind,
      title,
    })
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  return { message: `Added ${title} as a draft. Outline saved.` }
}

export async function saveCoursePageAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const publish = text(form, 'intent') === 'publish'
  const failed = await attempt(async (viewer) => {
    const cover = form.get('cover')
    await saveCoursePage(
      viewer,
      slug(form, 'course'),
      {
        title: text(form, 'title'),
        summary: text(form, 'summary'),
        outcomes: form.getAll('outcome').map(String),
        prerequisite: text(form, 'prerequisite'),
        cover: cover instanceof File && cover.size > 0 ? cover : undefined,
        removeCover: text(form, 'removeCover') === 'true',
      },
      { publish },
    )
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  return { message: publish ? 'Course page published.' : 'Course page saved as a draft.' }
}

// Lessons

export async function saveLessonAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const failed = await attempt(async (viewer) => {
    await saveLessonDraft(viewer, slug(form, 'course'), slug(form, 'lesson'), {
      blocks: json<LessonBlockInput[]>(form, 'blocks'),
      changeNote: text(form, 'changeNote'),
      uploads: uploads(form, 'upload:'),
    })
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  return { message: 'Draft saved. Learners won’t see it until you publish.' }
}

export async function publishLessonAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const lessonSlug = text(form, 'lesson')
  const failed = await attempt(async (viewer) => {
    await publishLesson(viewer, slug(form, 'course'), slug(form, 'lesson'), {
      changeNote: text(form, 'changeNote'),
    })
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  redirect(`${lessonPath(courseSlug, lessonSlug)}?done=published`)
}

/** Called by the replace form itself, so it can tell an interrupted upload from a refusal. */
export async function replaceFileAction(form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const lessonSlug = text(form, 'lesson')
  const file = form.get('file')
  const failed = await attempt(async (viewer) => {
    if (!(file instanceof File)) throw new Invalid('Choose a PDF to upload.')
    await replaceLessonFile(viewer, slug(form, 'course'), slug(form, 'lesson'), {
      fileId: text(form, 'fileId'),
      file,
      scope: text(form, 'scope') === 'all' ? 'all' : 'this',
    })
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  return { next: `${lessonPath(courseSlug, lessonSlug)}?done=replaced` }
}

export async function restoreVersionAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const lessonSlug = text(form, 'lesson')
  const failed = await attempt(async (viewer) => {
    const version = text(form, 'version')
    await restoreLessonVersion(viewer, slug(form, 'course'), slug(form, 'lesson'), version)
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  redirect(`${lessonPath(courseSlug, lessonSlug)}?done=restored`)
}

export async function resolveConflictAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const lessonSlug = text(form, 'lesson')
  const failed = await attempt(async (viewer) => {
    await resolveLessonConflict(viewer, slug(form, 'course'), slug(form, 'lesson'), {
      text: text(form, 'text'),
      theirVersionId: text(form, 'theirVersion'),
    })
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  redirect(`${lessonPath(courseSlug, lessonSlug)}?done=resolved`)
}

/** Undo an archive from the outline's confirmation. */
export async function restoreLessonAction(courseSlug: string, lessonSlug: string) {
  const form = new FormData()
  form.set('course', courseSlug)
  form.set('lesson', lessonSlug)
  form.set('archived', 'false')
  return archiveLessonAction({}, form)
}

export async function archiveLessonAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const lessonSlug = text(form, 'lesson')
  const archived = text(form, 'archived') === 'true'
  const failed = await attempt(async (viewer) => {
    await setLessonArchived(viewer, slug(form, 'course'), slug(form, 'lesson'), archived)
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  const outline = `/teach/courses/${courseSlug}/outline`
  redirect(archived ? `${outline}?archived=${lessonSlug}` : `${outline}?unarchived=${lessonSlug}`)
}

export async function saveAccessRulesAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const failed = await attempt(async (viewer) => {
    await saveAccessRules(viewer, slug(form, 'course'), json<AccessRuleInput[]>(form, 'rules'))
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  return {
    message: 'Rules saved as lesson drafts. Learners get them when each lesson is published.',
  }
}

// Assignments

export async function saveAssignmentAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const assignmentSlug = text(form, 'assignment')
  const publish = text(form, 'intent') === 'publish'
  let needsVersion = false
  const failed = await attempt(async (viewer) => {
    const due = text(form, 'dueAt')
    if (due && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(due)) {
      throw new Invalid('Enter the due date as a date and time.')
    }
    const input: AssignmentInput = {
      prompt: text(form, 'prompt'),
      dueAt: due ? zonedToUtc(due) : '',
      requirement: text(form, 'requirement'),
      revisions: text(form, 'revisions') as AssignmentInput['revisions'],
      rubric: json<AssignmentInput['rubric']>(form, 'rubric'),
    }
    await saveAssignment(viewer, slug(form, 'course'), slug(form, 'assignment'), input)
    if (!publish) return
    needsVersion = await rubricChangeAffectsWork(courseSlug, assignmentSlug)
    if (!needsVersion) await publishAssignment(viewer, courseSlug, assignmentSlug)
  })
  revalidateCourse(courseSlug)
  if (failed) return failed
  const base = `/teach/courses/${courseSlug}/assignments/${assignmentSlug}`
  if (needsVersion) redirect(`${base}/update`)
  return {
    message: publish
      ? 'Assignment published.'
      : 'Draft saved. Learners won’t see it until you publish.',
  }
}

export async function publishAssignmentAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const assignmentSlug = text(form, 'assignment')
  const failed = await attempt(async (viewer) => {
    await publishAssignment(viewer, slug(form, 'course'), slug(form, 'assignment'))
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  redirect(`/teach/courses/${courseSlug}/assignments/${assignmentSlug}?done=published`)
}

// Quizzes

export async function saveQuizAction(_: ActionState, form: FormData): Promise<ActionState> {
  const courseSlug = text(form, 'course')
  const publish = text(form, 'intent') === 'publish'
  const failed = await attempt(async (viewer) => {
    await saveQuiz(
      viewer,
      slug(form, 'course'),
      slug(form, 'quiz'),
      json<QuizInput>(form, 'data'),
      uploads(form, 'image:'),
      { publish },
    )
  })
  if (failed) return failed
  revalidateCourse(courseSlug)
  return {
    message: publish
      ? 'Quiz published.'
      : 'Quiz draft saved. Learners won’t see it until you publish.',
  }
}

// Videos

type VideoResult<T> = { error: string } | ({ error?: undefined } & T)

/** Starts a video upload: the browser then sends the file to `uploadUrl` itself. */
export async function startVideoUploadAction(
  courseSlug: string,
  file: { name: string; type: string; size: number },
): Promise<VideoResult<{ videoId: string; uploadUrl: string; contentType: string }>> {
  let result: { videoId: string; uploadUrl: string; contentType: string } | undefined
  const failed = await attempt(async (viewer) => {
    result = await createVideoUpload(viewer, courseSlug, file)
  })
  return failed?.error ? { error: failed.error } : result!
}

/** After the upload: queues the video for encoding and captions. */
export async function finishVideoUploadAction(
  courseSlug: string,
  videoId: string,
): Promise<VideoResult<{ video: VideoAsset }>> {
  const failed = await attempt(async (viewer) => {
    await finishVideoUpload(viewer, courseSlug, videoId)
  })
  if (failed?.error) return { error: failed.error }
  const video = await findVideo(videoId)
  return video ? { video } : { error: 'That upload wasn’t found. Choose the video again.' }
}

/** A video's progress through encoding and captions, for the people editing its course. */
export async function videoStatusAction(videoId: string): Promise<VideoAsset | undefined> {
  const viewer = await getViewer()
  const video = await findVideo(videoId)
  if (!viewer || !video || !video.courseSlug) return undefined
  return can(viewer, video.courseSlug, 'editContent') ? video : undefined
}
