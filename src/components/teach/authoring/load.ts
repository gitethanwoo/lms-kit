import { notFound } from 'next/navigation'

import type { Crumb } from '@/components/shell/topbar'
import {
  findAssignment,
  findLesson,
  findOutlineItem,
  findPerson,
  findQuiz,
  listSubmissions,
} from '@/lms/queries'
import { timeZone } from '@/lms/time'
import type { Assignment, Course, Lesson, OutlineItem } from '@/lms/types'
import { can, courseRole, requireTeachingCourse } from '@/lms/viewer'

/**
 * Lookups for the authoring routes. Each checks that the viewer teaches the
 * course first (people who don't go back to their course list); unknown slugs
 * become a 404. Content is the authoring view: latest saves, drafts included.
 */

export async function loadCourse(slug: string) {
  const { viewer, course } = await requireTeachingCourse(slug)
  if (!course) notFound()
  return {
    viewer,
    course,
    role: courseRole(viewer, course.slug) ?? 'grader',
    canEdit: can(viewer, course.slug, 'editContent'),
    canPublish: can(viewer, course.slug, 'publishLessons'),
  }
}

/** The outline row for a lesson that isn't in the outline (yet). */
function looseItem(lesson: Lesson): OutlineItem {
  return {
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    kind: 'lesson',
    format: lesson.format,
    state: lesson.archived ? 'archived' : lesson.published ? 'published' : 'draft',
    hasDraft: Boolean(lesson.published && lesson.draft),
  }
}

export async function loadLesson(courseSlug: string, slug: string) {
  const loaded = await loadCourse(courseSlug)
  const lesson = (await findLesson(courseSlug, slug)) ?? notFound()
  const item = findOutlineItem(loaded.course, lesson.slug) ?? looseItem(lesson)
  return { ...loaded, lesson, item }
}

export async function loadAssignment(courseSlug: string, slug: string) {
  const loaded = await loadCourse(courseSlug)
  const assignment = (await findAssignment(courseSlug, slug)) ?? notFound()
  return { ...loaded, assignment }
}

export async function loadQuiz(courseSlug: string, slug: string) {
  const loaded = await loadCourse(courseSlug)
  const quiz = (await findQuiz(courseSlug, slug)) ?? notFound()
  return { ...loaded, quiz }
}

/** "Nora Ellis", for "Ask Nora Ellis to publish". */
export async function instructorName(course: Course) {
  return (await findPerson(course.instructorId))?.name ?? 'the instructor'
}

export function coursePath(course: Pick<Course, 'slug'>) {
  return `/teach/courses/${course.slug}`
}

export function itemPath(course: Pick<Course, 'slug'>, item: { slug: string; kind: string }) {
  const folder =
    item.kind === 'quiz' ? 'quizzes' : item.kind === 'assignment' ? 'assignments' : 'lessons'
  return `${coursePath(course)}/${folder}/${item.slug}`
}

/** Courses › <course> › …rest */
export function courseCrumbs(course: Course, ...rest: Crumb[]): Crumb[] {
  return [
    { label: 'Courses', href: '/teach/courses' },
    { label: course.title, href: `${coursePath(course)}/outline` },
    ...rest,
  ]
}

/** Work handed in for an assignment: every attempt, and how much of it was graded. */
export async function submittedWork(assignment: Assignment) {
  const rows = await listSubmissions(assignment)
  let attempts = 0
  let graded = 0
  let waiting = 0
  for (const { submission } of rows) {
    attempts += submission.attempts.length
    graded += submission.attempts.filter((attempt) => attempt.review?.outcome === 'graded').length
    if (submission.status === 'submitted' || submission.status === 'resubmitted') waiting++
  }
  return { attempts, graded, waiting }
}

/** A UTC ISO time as "2026-12-11T17:00" on the app's clock, for a datetime-local input. */
export function wallClock(iso: string | undefined) {
  if (!iso) return ''
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(iso))
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
}

/** "America/New_York" as people say it: "New York time". */
export function timeZoneLabel() {
  return `${timeZone.split('/').pop()?.replace(/_/g, ' ')} time`
}
