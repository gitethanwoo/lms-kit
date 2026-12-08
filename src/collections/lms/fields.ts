import {
  ValidationError,
  type CollectionSlug,
  type Field,
  type FieldHook,
  type RelationshipField,
} from 'payload'
import { slugify } from 'payload/shared'

/** Course content that can sit in a course outline. */
export const outlineCollections = ['lessons', 'quizzes', 'assignments'] as const

/** The course a piece of content belongs to. */
export const courseField: RelationshipField = {
  name: 'course',
  type: 'relationship',
  relationTo: 'courses',
  required: true,
  index: true,
  admin: { position: 'sidebar' },
}

const idOf = (value: unknown) =>
  value && typeof value === 'object' && 'id' in value
    ? (value as { id: number | string }).id
    : value

/**
 * Fills and checks a slug within its course. Payload's own slug field dedupes
 * across the whole collection, which would turn a second course's
 * "introduction" into "introduction-1".
 */
const slugWithinCourse: FieldHook = async ({ collection, data, originalDoc, req, value }) => {
  const course = idOf(data?.course ?? originalDoc?.course)
  if (!collection || !course) return value
  const taken = async (slug: string) => {
    const { totalDocs } = await req.payload.count({
      collection: collection.slug as CollectionSlug,
      overrideAccess: true,
      req,
      where: {
        course: { equals: course },
        slug: { equals: slug },
        ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}),
      },
    })
    return totalDocs > 0
  }

  const given = typeof value === 'string' ? slugify(value) : ''
  if (given) {
    if (given === originalDoc?.slug) return given
    if (await taken(given)) {
      throw new ValidationError({
        errors: [{ message: 'Another item in this course already uses this slug.', path: 'slug' }],
      })
    }
    return given
  }
  if (originalDoc?.slug) return originalDoc.slug

  const base = slugify(String(data?.title ?? originalDoc?.title ?? '')) || collection.slug
  let slug = base
  for (let n = 2; await taken(slug); n += 1) slug = `${base}-${n}`
  return slug
}

/**
 * A slug that is unique within its course rather than across the site, so two
 * courses can each have an "introduction". Filled from the title when empty.
 * Pair with `perCourseSlugIndex`.
 */
export const courseSlugField: Field = {
  name: 'slug',
  type: 'text',
  required: true,
  index: true,
  admin: { position: 'sidebar', description: 'Filled from the title when left empty.' },
  // Before validation, so an empty slug is filled before `required` is checked.
  hooks: { beforeValidate: [slugWithinCourse] },
}

export const perCourseSlugIndex = [{ fields: ['course', 'slug'], unique: true }]

/** A short note on what changed, kept with the version. */
export const changeNoteField: Field = {
  name: 'changeNote',
  type: 'text',
  label: 'What changed',
  admin: { position: 'sidebar' },
}
