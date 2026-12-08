import type { Where } from 'payload'

import { notifyAnnouncement, notifyExtension, notifyInvited, notifyReviewReturned } from '../notify'
import { dbId, isDbId, lms, refId } from '../payload'
import {
  courseIdFor,
  currentRubric,
  findCourse,
  findSubmissionById,
  listRoster,
  listTeam,
  needsReview,
  outlineItems,
  findAssignment,
  rubricTotal,
} from '../queries'
import { timeZone, zonedToUtc } from '../time'
import type { TeamRole } from '../types'
import { can, courseRole, Forbidden, type Viewer } from '../viewer'

import { as, Invalid, recordCompletion } from './shared'

/**
 * Writes for the teaching workspace: reviewing work, extensions, the roster,
 * the teaching team and announcements. See `./shared` for the pattern.
 *
 * Who may do what: graders and instructors review work; everything else here
 * is for the course's instructors.
 *
 * Email: after a write succeeds, invitations, posted announcements, returned
 * reviews and extensions (unless the instructor opts out) are emailed through
 * `../notify`. Sending happens in the background and never fails the write.
 */

const trusted = { overrideAccess: true } as const

export const teamRoles: TeamRole[] = ['instructor', 'editor', 'grader']

export function isTeamRole(value: unknown): value is TeamRole {
  return typeof value === 'string' && (teamRoles as string[]).includes(value)
}

function assertInstructor(viewer: Viewer, courseSlug: string) {
  if (courseRole(viewer, courseSlug) !== 'instructor') throw new Forbidden()
}

function assertGrader(viewer: Viewer, courseSlug: string) {
  if (!can(viewer, courseSlug, 'gradeSubmissions')) throw new Forbidden()
}

async function requireCourseId(courseSlug: string) {
  const courseId = await courseIdFor(courseSlug)
  if (courseId === undefined) throw new Invalid('That course doesn’t exist any more.')
  return courseId
}

function cleanText(value: string, { label, max }: { label: string; max: number }) {
  const text = value.trim()
  if (text.length > max) throw new Invalid(`${label} can be up to ${max} characters.`)
  return text
}

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

async function findUserByEmail(email: string) {
  const payload = await lms()
  const result = await payload.find({
    collection: 'users',
    where: { email: { equals: email.toLowerCase() } },
    depth: 0,
    limit: 1,
    ...trusted,
  })
  return result.docs[0]
}

// Reviews

export type ReviewOutcome = 'revision-requested' | 'graded'

export function isReviewOutcome(value: unknown): value is ReviewOutcome {
  return value === 'revision-requested' || value === 'graded'
}

/**
 * Review the latest attempt of a submission that is waiting for review:
 * request a revision, or return a grade against the published rubric. A grade
 * also completes the assignment in the learner's progress.
 */
export async function reviewSubmission(
  viewer: Viewer,
  input: {
    submissionId: string
    outcome: ReviewOutcome
    /** Rubric row id → the score as typed; blank when not given. */
    scores: Record<string, string | undefined>
    feedback: string
  },
) {
  const found = await findSubmissionById(input.submissionId)
  if (!found) throw new Invalid('That submission doesn’t exist any more.')
  const { assignment, submission } = found
  assertGrader(viewer, assignment.courseSlug)
  if (!needsReview(submission)) {
    throw new Invalid('This work has already been reviewed. Reload to see where it stands.')
  }

  const feedback = cleanText(input.feedback, { label: 'Feedback', max: 5000 })
  const criteria = currentRubric(assignment).criteria
  const scores: { criterion: string; score: number }[] = []
  for (const criterion of criteria) {
    const raw = input.scores[criterion.id]?.trim()
    if (!raw) continue
    const score = Number(raw)
    if (!Number.isInteger(score) || score < 0 || score > criterion.points) {
      throw new Invalid(`Give ${criterion.title} a whole number from 0 to ${criterion.points}.`)
    }
    scores.push({ criterion: criterion.id, score })
  }
  if (input.outcome === 'graded' && scores.length < criteria.length) {
    throw new Invalid('Score every rubric row before returning a grade.')
  }
  if (input.outcome === 'revision-requested' && !feedback) {
    throw new Invalid('Write feedback so the learner knows what to revise.')
  }

  const payload = await lms()
  const doc = await payload.findByID({
    collection: 'submissions',
    id: dbId(input.submissionId),
    depth: 0,
    ...trusted,
  })
  const rows = doc.attempts ?? []
  if (rows.length === 0) throw new Invalid('Nothing has been submitted yet.')
  const now = new Date().toISOString()
  const review = {
    reviewer: viewer.user.id,
    at: now,
    outcome: input.outcome,
    scores,
    feedback,
  }
  // Send every row back with its id, so earlier attempts and reviews stay as they were.
  const attempts = rows.map((row, index) => (index === rows.length - 1 ? { ...row, review } : row))
  await payload.update({
    collection: 'submissions',
    id: doc.id,
    data: { attempts, status: input.outcome },
    ...as(viewer),
  })

  if (input.outcome === 'graded') {
    await completeAssignment(viewer, assignment.courseSlug, assignment.id, submission.learnerId)
  }

  notifyReviewReturned({
    courseSlug: assignment.courseSlug,
    assignment: { slug: assignment.slug, title: assignment.title },
    learnerId: submission.learnerId,
    outcome: input.outcome,
    score: scores.reduce((sum, row) => sum + row.score, 0),
    total: rubricTotal(criteria),
    feedback,
    reviewedBy: viewer.person.name,
  })

  return {
    courseSlug: assignment.courseSlug,
    assignmentSlug: assignment.slug,
    outcome: input.outcome,
  }
}

/**
 * Mark a graded assignment complete in the learner's progress, and the course
 * complete when every published item is.
 */
async function completeAssignment(
  viewer: Viewer,
  courseSlug: string,
  assignmentId: string,
  learnerId: string,
) {
  if (!isDbId(learnerId)) return
  const courseId = await requireCourseId(courseSlug)
  const payload = await lms()
  const enrollment = (
    await payload.find({
      collection: 'enrollments',
      where: { course: { equals: courseId }, learner: { equals: dbId(learnerId) } },
      depth: 0,
      limit: 1,
      ...trusted,
    })
  ).docs[0]
  if (!enrollment) return

  const published = await findCourse(courseSlug, { view: 'learning' })
  if (!published) return
  await recordCompletion(
    viewer,
    published,
    enrollment,
    { kind: 'assignment', id: assignmentId },
    { moveOn: false },
  )
}

// Extensions

/** "17:00" for an instant, on the app's clock. */
function wallClockTime(iso: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(iso))
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '00'
  return `${get('hour')}:${get('minute')}`
}

/**
 * Give one learner a later deadline for one assignment. The time of day stays
 * the assignment's; `day` is the new date (YYYY-MM-DD) on the app's clock.
 */
export async function grantExtension(
  viewer: Viewer,
  input: {
    courseSlug: string
    learnerId: string
    assignmentId: string
    day: string
    reason: string
    /** Email the learner their new deadline. On unless turned off. */
    notify?: boolean
  },
) {
  assertInstructor(viewer, input.courseSlug)
  const roster = await listRoster(input.courseSlug)
  const entry = roster.find((row) => row.learnerId && row.learnerId === input.learnerId)
  if (!entry?.learnerId) throw new Invalid('That learner isn’t in this course.')

  const course = await findCourse(input.courseSlug)
  const item = course
    ? outlineItems(course).find(
        (candidate) => candidate.kind === 'assignment' && candidate.id === input.assignmentId,
      )
    : undefined
  const assignment = item ? await findAssignment(input.courseSlug, item.slug) : undefined
  if (!assignment) throw new Invalid('That assignment isn’t in this course.')

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.day) || Number.isNaN(Date.parse(input.day))) {
    throw new Invalid('Pick a day for the new deadline.')
  }
  const until = zonedToUtc(
    `${input.day}T${assignment.dueAt ? wallClockTime(assignment.dueAt) : '23:59'}`,
  )
  if (assignment.dueAt && Date.parse(until) <= Date.parse(assignment.dueAt)) {
    throw new Invalid('Pick a day after the course deadline.')
  }
  const reason = cleanText(input.reason, { label: 'The reason', max: 200 })

  const payload = await lms()
  const where: Where = {
    assignment: { equals: dbId(assignment.id) },
    learner: { equals: dbId(entry.learnerId) },
  }
  const existing = (
    await payload.find({ collection: 'submissions', where, depth: 0, limit: 1, ...trusted })
  ).docs[0]
  const extension = { until, reason, grantedBy: viewer.user.id }
  if (existing) {
    await payload.update({
      collection: 'submissions',
      id: existing.id,
      data: { extension },
      ...as(viewer),
    })
  } else {
    await payload.create({
      collection: 'submissions',
      data: {
        assignment: dbId(assignment.id),
        learner: dbId(entry.learnerId),
        status: 'not-started',
        extension,
      },
      ...as(viewer),
    })
  }
  const notified = input.notify !== false
  if (notified) {
    notifyExtension({
      courseSlug: input.courseSlug,
      assignment: { slug: assignment.slug, title: assignment.title },
      learnerId: entry.learnerId,
      until,
      grantedBy: viewer.person.name,
    })
  }
  return { until, notified }
}

// Roster

/** Split a pasted list of addresses: commas, semicolons, spaces or new lines. */
export function parseEmails(text: string) {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/)
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean),
    ),
  ]
}

/**
 * Invite people to a course by email. Someone who already has an account is
 * linked to the invitation; anyone already enrolled or invited is skipped.
 */
export async function inviteLearners(
  viewer: Viewer,
  input: { courseSlug: string; emails: string },
) {
  assertInstructor(viewer, input.courseSlug)
  const emails = parseEmails(input.emails)
  if (emails.length === 0) throw new Invalid('Add at least one email address.')
  if (emails.length > 100) throw new Invalid('Invite up to 100 people at a time.')
  const invalid = emails.filter((email) => !emailPattern.test(email))
  if (invalid.length > 0) {
    throw new Invalid(
      `${invalid.length === 1 ? 'This doesn’t look like an email address' : 'These don’t look like email addresses'}: ${invalid.join(', ')}`,
    )
  }

  const courseId = await requireCourseId(input.courseSlug)
  const payload = await lms()
  const roster = await listRoster(input.courseSlug)
  const invitedEmails = new Set(
    roster.flatMap((row) => (row.email ? [row.email.toLowerCase()] : [])),
  )
  const learnerIds = new Set(roster.flatMap((row) => (row.learnerId ? [row.learnerId] : [])))
  const users = await payload.find({
    collection: 'users',
    where: { email: { in: emails } },
    depth: 0,
    limit: 0,
    pagination: false,
    ...trusted,
  })
  const userByEmail = new Map(users.docs.map((user) => [user.email.toLowerCase(), user]))

  const invitees: { email: string; userId?: string }[] = []
  let skipped = 0
  for (const email of emails) {
    const user = userByEmail.get(email)
    if (invitedEmails.has(email) || (user && learnerIds.has(String(user.id)))) {
      skipped++
      continue
    }
    await payload.create({
      collection: 'enrollments',
      data: { course: courseId, email, learner: user?.id ?? null, status: 'invited' },
      ...as(viewer),
    })
    invitees.push({ email, userId: user ? String(user.id) : undefined })
  }
  notifyInvited({ courseSlug: input.courseSlug, invitees, invitedBy: viewer.person.name })
  return { invited: invitees.length, skipped }
}

/** Take a learner or an invitation off the course. Their submitted work is kept. */
export async function removeLearner(
  viewer: Viewer,
  input: { courseSlug: string; enrollmentId: string },
) {
  assertInstructor(viewer, input.courseSlug)
  const courseId = await requireCourseId(input.courseSlug)
  const payload = await lms()
  const enrollment = isDbId(input.enrollmentId)
    ? await payload.findByID({
        collection: 'enrollments',
        id: dbId(input.enrollmentId),
        depth: 0,
        disableErrors: true,
        ...trusted,
      })
    : null
  if (!enrollment || refId(enrollment.course) !== String(courseId)) {
    throw new Invalid('That person isn’t on this course’s roster any more.')
  }
  await payload.delete({ collection: 'enrollments', id: enrollment.id, ...as(viewer) })
  return { removed: true }
}

// Teaching team

async function teamDoc(courseSlug: string, memberId: string) {
  if (!isDbId(memberId)) return undefined
  const courseId = await requireCourseId(courseSlug)
  const payload = await lms()
  const result = await payload.find({
    collection: 'course-team',
    where: { course: { equals: courseId }, member: { equals: dbId(memberId) } },
    depth: 0,
    limit: 1,
    ...trusted,
  })
  return result.docs[0]
}

async function assertKeepsAnInstructor(courseSlug: string, memberId: string) {
  const course = await findCourse(courseSlug)
  if (course?.instructorId === memberId) {
    throw new Invalid('The course owner always stays an instructor.')
  }
  const team = await listTeam(courseSlug)
  const instructors = team.filter((member) => member.role === 'instructor')
  if (instructors.length === 1 && instructors[0].personId === memberId) {
    throw new Invalid(
      'A course needs at least one instructor. Make someone else an instructor first.',
    )
  }
}

export async function changeTeamRole(
  viewer: Viewer,
  input: { courseSlug: string; memberId: string; role: string },
) {
  assertInstructor(viewer, input.courseSlug)
  if (!isTeamRole(input.role)) throw new Invalid('Choose a role.')
  const doc = await teamDoc(input.courseSlug, input.memberId)
  if (!doc) throw new Invalid('That person isn’t on the teaching team any more.')
  if (doc.role === input.role) return { memberId: input.memberId }
  if (doc.role === 'instructor') await assertKeepsAnInstructor(input.courseSlug, input.memberId)
  const payload = await lms()
  await payload.update({
    collection: 'course-team',
    id: doc.id,
    data: { role: input.role },
    ...as(viewer),
  })
  return { memberId: input.memberId }
}

/** Add someone who already has an account to the teaching team. */
export async function addTeamMember(
  viewer: Viewer,
  input: { courseSlug: string; email: string; role: string },
) {
  assertInstructor(viewer, input.courseSlug)
  const email = input.email.trim().toLowerCase()
  if (!emailPattern.test(email)) throw new Invalid('Enter an email address.')
  if (!isTeamRole(input.role)) throw new Invalid('Choose a role.')
  const user = await findUserByEmail(email)
  if (!user) {
    throw new Invalid(
      `No one with ${email} has an account yet. They need to sign up before you can add them.`,
    )
  }
  if (await teamDoc(input.courseSlug, String(user.id))) {
    throw new Invalid(`${user.name || email} is already on the teaching team.`)
  }
  const payload = await lms()
  await payload.create({
    collection: 'course-team',
    data: { course: await requireCourseId(input.courseSlug), member: user.id, role: input.role },
    ...as(viewer),
  })
  return { memberId: String(user.id) }
}

export async function removeTeamMember(
  viewer: Viewer,
  input: { courseSlug: string; memberId: string },
) {
  assertInstructor(viewer, input.courseSlug)
  const doc = await teamDoc(input.courseSlug, input.memberId)
  if (!doc) throw new Invalid('That person isn’t on the teaching team any more.')
  await assertKeepsAnInstructor(input.courseSlug, input.memberId)
  const payload = await lms()
  await payload.delete({ collection: 'course-team', id: doc.id, ...as(viewer) })
  return { removed: true }
}

// Announcements

/**
 * Save an announcement as a draft, or post it (publish; `postedAt` is set by
 * the collection). Pass `announcementId` to change a draft; posted
 * announcements can't be changed here.
 */
export async function saveAnnouncement(
  viewer: Viewer,
  input: {
    courseSlug: string
    announcementId?: string
    subject: string
    message: string
    intent: 'draft' | 'post'
  },
) {
  assertInstructor(viewer, input.courseSlug)
  const subject = cleanText(input.subject, { label: 'The subject', max: 150 })
  const message = cleanText(input.message, { label: 'The message', max: 5000 })
  if (!subject) throw new Invalid('Add a subject.')
  if (input.intent === 'post' && !message) throw new Invalid('Write a message before posting.')

  const courseId = await requireCourseId(input.courseSlug)
  const payload = await lms()
  const status = input.intent === 'post' ? { _status: 'published' as const } : {}
  const announce = () =>
    notifyAnnouncement({
      courseSlug: input.courseSlug,
      subject,
      message,
      postedBy: viewer.person.name,
    })

  if (input.announcementId) {
    const existing = isDbId(input.announcementId)
      ? await payload.findByID({
          collection: 'announcements',
          id: dbId(input.announcementId),
          depth: 0,
          disableErrors: true,
          ...trusted,
        })
      : null
    if (!existing || refId(existing.course) !== String(courseId)) {
      throw new Invalid('That draft doesn’t exist any more.')
    }
    if (existing._status === 'published') {
      throw new Invalid('This announcement is already posted, so it can’t be changed.')
    }
    await payload.update({
      collection: 'announcements',
      id: existing.id,
      data: { subject, message, ...status },
      draft: input.intent === 'draft',
      ...as(viewer),
    })
    if (input.intent === 'post') announce()
    return { id: String(existing.id), posted: input.intent === 'post' }
  }

  const created = await payload.create({
    collection: 'announcements',
    data: { course: courseId, subject, message, audience: 'all-enrolled', ...status },
    draft: input.intent === 'draft',
    ...as(viewer),
  })
  if (input.intent === 'post') announce()
  return { id: String(created.id), posted: input.intent === 'post' }
}
