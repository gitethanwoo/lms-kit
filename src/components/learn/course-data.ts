import type { Moment } from '@/lms/demo/moments'
import {
  findOutlineItem,
  getPerson,
  learnerItems,
  listCourses,
  listRoster,
  lockReason,
  type PlacedItem,
} from '@/lms/queries'
import type { Course, LearnerProgress, OutlineItem } from '@/lms/types'

/** Learner-side helpers built on the shared queries. */

export const LEARNER_ID = 'maya-chen'

/** Adds `?moment=` (and any extra params) to a learner link so the demo stays coherent. */
export function at(href: string, moment: Moment, extra: Record<string, string> = {}) {
  const [path, query] = href.split('?')
  const search = new URLSearchParams(query)
  search.set('moment', moment)
  for (const [key, value] of Object.entries(extra)) search.set(key, value)
  return `${path}?${search.toString()}`
}

export function itemHref(courseSlug: string, item: Pick<OutlineItem, 'kind' | 'slug'>) {
  const base = `/learning/${courseSlug}`
  if (item.kind === 'quiz') return `${base}/quizzes/${item.slug}`
  if (item.kind === 'assignment') return `${base}/assignments/${item.slug}`
  return `${base}/lessons/${item.slug}`
}

export function openLabel(item: Pick<OutlineItem, 'kind'>) {
  if (item.kind === 'quiz') return 'Open quiz'
  if (item.kind === 'assignment') return 'Open assignment'
  return 'Open lesson'
}

/** Courses Maya is enrolled in. */
export function enrolledCourses(moment: Moment): Course[] {
  return listCourses({ moment }).filter(
    (course) =>
      course.state === 'published' &&
      listRoster(course.slug).some(
        (enrollment) => enrollment.learnerId === LEARNER_ID && enrollment.status === 'enrolled',
      ),
  )
}

export function instructorOf(course: Course) {
  return getPerson(course.instructorId)
}

export type ItemProgress = 'completed' | 'current' | 'locked' | 'open'

export function itemProgress(
  course: Course,
  item: OutlineItem,
  progress: LearnerProgress,
): ItemProgress {
  if (progress.completed.includes(item.slug)) return 'completed'
  if (progress.current?.slug === item.slug) return 'current'
  if (lockReason(course, item, progress)) return 'locked'
  return 'open'
}

/** The next item a learner can see after `slug`, archived items skipped. */
export function nextLearnerItem(course: Course, slug: string): PlacedItem | undefined {
  const all = course.modules.flatMap((module) =>
    module.items.map((item) => ({
      ...item,
      moduleTitle: module.title,
      moduleNumber: module.number,
    })),
  )
  const index = all.findIndex((item) => item.slug === slug)
  return all.slice(index + 1).find((item) => item.state === 'published')
}

/** Where Maya is: the current item, else the first item she hasn't completed. */
export function currentItem(course: Course, progress: LearnerProgress) {
  if (progress.current) return findOutlineItem(course, progress.current.slug)
  return learnerItems(course).find((item) => !progress.completed.includes(item.slug))
}

/**
 * The demo moment that follows finishing an item, so "Complete lesson" moves
 * the journey forward. Unknown items keep the current moment.
 */
export function momentAfterCompleting(slug: string, moment: Moment): Moment {
  const next: Record<string, Moment> = {
    'getting-started': 'watching',
    'finding-light': 'quiz',
    'reading-light': 'quiz-done',
    'working-with-shadow': 'drafting',
  }
  return next[slug] ?? moment
}
