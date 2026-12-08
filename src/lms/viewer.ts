import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import type { User } from '@/payload-types'

import { lms } from './payload'
import {
  findCourse,
  listCourses,
  listEnrollmentsFor,
  permissionsFor,
  toPerson,
  type PermissionKey,
} from './queries'
import type { Course, Person, TeamRole } from './types'

/**
 * Who is looking, and what they may do. Pages call these before reading data,
 * and every server action calls them again: rendering a form is not a check.
 *
 * Global roles (`users.role`) decide who may use the Payload admin panel. What
 * someone may do in a course comes from the course team: instructors do
 * everything, editors edit content, graders grade. Admins act as instructors
 * on every course.
 */

export type Viewer = {
  user: User
  person: Person
  /** Course slug → role, for every course the viewer teaches. */
  team: Map<string, TeamRole>
  isAdmin: boolean
}

export class Forbidden extends Error {
  constructor(message = 'You do not have access to this.') {
    super(message)
    this.name = 'Forbidden'
  }
}

/** The signed-in person, or null. One lookup per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const payload = await lms()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return null
  const memberships = await payload.find({
    collection: 'course-team',
    where: { member: { equals: user.id } },
    depth: 1,
    limit: 0,
    pagination: false,
    overrideAccess: true,
  })
  const team = new Map<string, TeamRole>()
  for (const membership of memberships.docs) {
    if (typeof membership.course === 'object') team.set(membership.course.slug, membership.role)
  }
  return { user, person: toPerson(user), team, isAdmin: user.role === 'admin' }
})

/** The viewer, or a trip to the sign-in page. */
export async function requireViewer(returnTo?: string): Promise<Viewer> {
  const viewer = await getViewer()
  if (!viewer) {
    redirect(returnTo ? `/sign-in?returnTo=${encodeURIComponent(returnTo)}` : '/sign-in')
  }
  return viewer
}

/** True when the viewer can open the instructor workspace. */
export function canTeach(viewer: Viewer | null): boolean {
  if (!viewer) return false
  return viewer.isAdmin || viewer.user.role === 'instructor' || viewer.team.size > 0
}

/** The viewer, if they teach; learners go to their own workspace. */
export async function requireTeacher(): Promise<Viewer> {
  const viewer = await requireViewer()
  if (!canTeach(viewer)) redirect('/learning')
  return viewer
}

/** The viewer's role in a course, if they teach it. */
export function courseRole(viewer: Viewer, courseSlug: string): TeamRole | undefined {
  return viewer.team.get(courseSlug) ?? (viewer.isAdmin ? 'instructor' : undefined)
}

/** True when the viewer may do this in the course without asking anyone. */
export function can(viewer: Viewer, courseSlug: string, permission: PermissionKey) {
  const role = courseRole(viewer, courseSlug)
  return Boolean(role && permissionsFor(role)[permission] === 'allowed')
}

/**
 * True when the viewer may do this in the course, or start it for an
 * instructor to finish (an editor's publish request).
 */
export function canStart(viewer: Viewer, courseSlug: string, permission: PermissionKey) {
  const role = courseRole(viewer, courseSlug)
  return Boolean(role && permissionsFor(role)[permission] !== 'not-allowed')
}

/** For server actions: throws unless the viewer may do this in the course. */
export async function assertCan(courseSlug: string, permission: PermissionKey): Promise<Viewer> {
  const viewer = await getViewer()
  if (!viewer || !can(viewer, courseSlug, permission)) throw new Forbidden()
  return viewer
}

/** Courses the viewer teaches, latest saves included. */
export async function teachingCourses(viewer: Viewer): Promise<Course[]> {
  const courses = await listCourses()
  return viewer.isAdmin ? courses : courses.filter((course) => viewer.team.has(course.slug))
}

/**
 * For pages in the instructor workspace that belong to one course: the course
 * (authoring view) and the viewer. 404 when it doesn't exist, back to the
 * course list when the viewer isn't on its team.
 */
export async function requireTeachingCourse(courseSlug: string) {
  const viewer = await requireTeacher()
  const course = await findCourse(courseSlug)
  if (!course) return { viewer, course: undefined }
  if (!courseRole(viewer, course.slug)) redirect('/teach/courses')
  return { viewer, course }
}

/** Courses the viewer is enrolled in (published only), in title order. */
export async function enrolledCourses(viewer: Viewer): Promise<Course[]> {
  const enrollments = await listEnrollmentsFor(viewer.person.id)
  const enrolled = new Set(
    enrollments.filter((enrollment) => enrollment.status === 'enrolled').map((e) => e.courseSlug),
  )
  const courses = await listCourses({ view: 'learning' })
  return courses.filter((course) => enrolled.has(course.slug))
}

/** True when the viewer is enrolled in the course. */
export async function isEnrolled(viewer: Viewer, courseSlug: string) {
  const enrollments = await listEnrollmentsFor(viewer.person.id)
  return enrollments.some(
    (enrollment) => enrollment.courseSlug === courseSlug && enrollment.status === 'enrolled',
  )
}

/**
 * For learner pages inside a course: the viewer and the published course.
 * Visitors sign in first; people who aren't enrolled see the course page.
 */
export async function requireEnrollment(courseSlug: string) {
  const viewer = await requireViewer(`/learning/${courseSlug}`)
  const course = await findCourse(courseSlug, { view: 'learning' })
  if (!course) return { viewer, course: undefined }
  if (!(await isEnrolled(viewer, courseSlug))) redirect(`/discover/${courseSlug}`)
  return { viewer, course }
}

