import type { Access, CollectionConfig } from 'payload'

import { isStaff } from '@/access/lms'
import { hasRole } from '@/access/roles'
import { staticDir } from '../static-dir'

/**
 * Learners may open a document when a published lesson in a course they are
 * enrolled in links to it.
 */
const readDocuments: Access = async ({ req }) => {
  if (hasRole(req.user, 'admin', 'instructor')) return true
  if (!req.user) return false

  const enrollments = await req.payload.find({
    collection: 'enrollments',
    depth: 0,
    limit: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { course: true },
    where: { learner: { equals: req.user.id }, status: { equals: 'enrolled' } },
  })
  const courses = enrollments.docs.map((enrollment) => enrollment.course)
  if (courses.length === 0) return false

  const lessons = await req.payload.find({
    collection: 'lessons',
    depth: 0,
    limit: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { blocks: true },
    where: {
      course: { in: courses },
      _status: { equals: 'published' },
      archived: { not_equals: true },
    },
  })
  const ids = lessons.docs.flatMap((lesson) =>
    (lesson.blocks ?? []).flatMap((block) => (block.blockType === 'file' ? [block.document] : [])),
  )
  return ids.length ? { id: { in: ids } } : false
}

/** Worksheets and other files lessons link to. */
export const Documents: CollectionConfig = {
  slug: 'documents',
  admin: { group: 'Courses', useAsTitle: 'filename' },
  access: {
    create: isStaff,
    delete: isStaff,
    read: readDocuments,
    update: isStaff,
  },
  upload: { mimeTypes: ['application/pdf'], staticDir: staticDir('documents') },
  fields: [
    { name: 'pages', type: 'number', min: 1 },
    {
      name: 'preview',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'An image of the first page.' },
    },
  ],
}
