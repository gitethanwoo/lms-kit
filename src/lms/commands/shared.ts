import { revalidatePath } from 'next/cache'

import type { Enrollment as EnrollmentDoc } from '@/payload-types'

import { dbId, lms, refId } from '../payload'
import { collectionOf, learnerItems, type PlacedItem } from '../queries'
import type { Course, ItemKind } from '../types'
import type { Viewer } from '../viewer'

/**
 * Writes for the app. Commands live in this folder, one file per area
 * (authoring, teaching, learning). Each command:
 *
 * 1. takes the `Viewer` and checks what they may do (`can`, `courseRole`,
 *    enrollment) — throw `Forbidden` from `../viewer` when they may not, and
 *    `Invalid` when the change itself can't be made;
 * 2. takes ids and the person's change, never whole records from the client,
 *    and re-reads anything else it needs;
 * 3. writes through Payload's Local API with `...as(viewer)`, so Payload
 *    records who made the change (`updatedBy`, and lesson version history);
 * 4. returns plain data (no Payload documents).
 *
 * Server actions (`'use server'` files beside the forms) call a command, then
 * `revalidateCourse` / `redirect`.
 */

/**
 * A change that can't be made, with a reason written for the person making
 * it. Actions show its message as is; any other error gets a generic one.
 */
export class Invalid extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'Invalid'
  }
}

/** Write as the viewer, past collection access: commands do their own checks. */
export function as(viewer: Viewer) {
  return { user: viewer.user, overrideAccess: true } as const
}

/** A relationship value for an outline item. */
export function itemRef(kind: ItemKind, id: string) {
  const relationTo = ({ lesson: 'lessons', quiz: 'quizzes', assignment: 'assignments' } as const)[
    kind
  ]
  return { relationTo, value: dbId(id) }
}

/** An uploaded `File` as Payload's Local API takes it. */
export async function payloadFile(file: File) {
  const data = Buffer.from(await file.arrayBuffer())
  return { data, mimetype: file.type, name: file.name, size: data.byteLength }
}

/** Every page in both workspaces that can show this course. */
export function revalidateCourse(courseSlug: string) {
  revalidatePath(`/teach/courses/${courseSlug}`, 'layout')
  revalidatePath(`/learning/${courseSlug}`, 'layout')
  revalidatePath(`/discover/${courseSlug}`)
  revalidatePath('/teach', 'layout')
  revalidatePath('/learning')
  revalidatePath('/assignments')
  revalidatePath('/feedback')
}

type Ref = { relationTo: string; value: number | { id: number } }
const kindOf = { lessons: 'lesson', quizzes: 'quiz', assignments: 'assignment' } as const
const refKey = (ref: Ref) => `${ref.relationTo}:${refId(ref.value)}`
const itemKey = (item: Pick<PlacedItem, 'kind' | 'id'>) => `${collectionOf[item.kind]}:${item.id}`

/**
 * Marks an item complete in a learner's progress and records when the whole
 * published course is done. The learner's place moves to the next item they
 * haven't completed when they finished it themselves (`moveOn`), or when it
 * was the item they were on.
 */
export async function recordCompletion(
  viewer: Viewer,
  course: Course,
  enrollment: EnrollmentDoc,
  item: Pick<PlacedItem, 'kind' | 'id'>,
  { moveOn }: { moveOn: boolean },
) {
  const completed = (enrollment.completed ?? []).map((ref) =>
    itemRef(kindOf[ref.relationTo as keyof typeof kindOf], refId(ref.value) ?? ''),
  )
  const done = new Set(completed.map(refKey))
  if (!done.has(itemKey(item))) {
    completed.push(itemRef(item.kind, item.id))
    done.add(itemKey(item))
  }
  const items = learnerItems(course)
  const open = (candidate: PlacedItem) => !done.has(itemKey(candidate))
  const index = items.findIndex((candidate) => itemKey(candidate) === itemKey(item))
  const next = items.slice(index + 1).find(open) ?? items.find(open)
  const courseComplete = items.length > 0 && items.every((candidate) => !open(candidate))
  const current = enrollment.current?.item
  const wasHere = current ? refKey(current) === itemKey(item) : true

  const payload = await lms()
  await payload.update({
    collection: 'enrollments',
    id: enrollment.id,
    data: {
      completed,
      ...(moveOn || wasHere
        ? { current: { item: next ? itemRef(next.kind, next.id) : null, positionSeconds: null } }
        : {}),
      completedAt: courseComplete ? (enrollment.completedAt ?? new Date().toISOString()) : null,
    },
    ...as(viewer),
  })
  return { next, courseComplete }
}
