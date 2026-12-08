import { notFound } from 'next/navigation'

import type { Crumb } from '@/components/shell/topbar'
import {
  findAssignment,
  findCourse,
  findLesson,
  findOutlineItem,
  findQuiz,
  listSubmissions,
} from '@/lms/queries'
import type { Course } from '@/lms/types'

/** Lookups for the authoring routes: unknown slugs become a 404. */

export function loadCourse(slug: string) {
  return findCourse(slug) ?? notFound()
}

export function loadLesson(courseSlug: string, slug: string) {
  const course = loadCourse(courseSlug)
  const lesson = findLesson(courseSlug, slug) ?? notFound()
  const item = findOutlineItem(course, slug) ?? notFound()
  return { course, lesson, item }
}

export function loadAssignment(courseSlug: string, slug: string) {
  const course = loadCourse(courseSlug)
  const assignment = findAssignment(courseSlug, slug) ?? notFound()
  return { course, assignment }
}

export function loadQuiz(courseSlug: string, slug: string) {
  const course = loadCourse(courseSlug)
  const quiz = findQuiz(courseSlug, slug) ?? notFound()
  return { course, quiz }
}

export function coursePath(course: Pick<Course, 'slug'>) {
  return `/teach/courses/${course.slug}`
}

export function itemPath(course: Pick<Course, 'slug'>, item: { slug: string; kind: string }) {
  const folder = item.kind === 'quiz' ? 'quizzes' : item.kind === 'assignment' ? 'assignments' : 'lessons'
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

/** Work already handed in for an assignment: every attempt, by every learner. */
export function submittedAttemptCount(assignmentSlug: string) {
  return listSubmissions(assignmentSlug).reduce((sum, { submission }) => sum + submission.attempts.length, 0)
}
