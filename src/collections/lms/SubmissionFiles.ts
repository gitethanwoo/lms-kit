import type { Access, CollectionConfig } from 'payload'

import { isSignedIn, isStaff } from '@/access/lms'
import { hasRole } from '@/access/roles'
import { staticDir } from '../static-dir'

/**
 * Learners open their own files. People who grade a course (its instructors and
 * graders, whatever their global role) open the files handed in to it.
 */
const readSubmissionFiles: Access = async ({ req }) => {
  if (hasRole(req.user, 'admin', 'instructor')) return true
  if (!req.user) return false
  const own = { owner: { equals: req.user.id } }
  const find = { depth: 0, limit: 0, overrideAccess: true, pagination: false, req } as const

  const team = await req.payload.find({
    collection: 'course-team',
    ...find,
    select: { course: true },
    where: { member: { equals: req.user.id }, role: { in: ['instructor', 'grader'] } },
  })
  if (team.docs.length === 0) return own

  const assignments = await req.payload.find({
    collection: 'assignments',
    ...find,
    select: {},
    where: { course: { in: team.docs.map((row) => row.course) } },
  })
  if (assignments.docs.length === 0) return own

  const submissions = await req.payload.find({
    collection: 'submissions',
    ...find,
    select: { attempts: { file: true } },
    where: { assignment: { in: assignments.docs.map((doc) => doc.id) } },
  })
  const files = submissions.docs.flatMap((doc) =>
    (doc.attempts ?? []).map((attempt) => attempt.file),
  )
  return files.length ? { or: [own, { id: { in: files } }] } : own
}

/** Files learners hand in. */
export const SubmissionFiles: CollectionConfig = {
  slug: 'submission-files',
  admin: { group: 'Teaching' },
  access: {
    create: isSignedIn,
    delete: isStaff,
    read: readSubmissionFiles,
    update: isStaff,
  },
  upload: {
    staticDir: staticDir('submission-files'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
  },
  fields: [
    { name: 'alt', type: 'text', admin: { description: 'What the photograph shows.' } },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      admin: { position: 'sidebar', readOnly: true },
      hooks: {
        // The uploader owns the file; staff can upload on someone's behalf by setting it.
        beforeChange: [
          ({ req, value }) =>
            hasRole(req.user, 'admin', 'instructor') ? (value ?? req.user?.id) : req.user?.id,
        ],
      },
    },
  ],
}
