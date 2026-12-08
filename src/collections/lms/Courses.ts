import type { CollectionConfig } from 'payload'

import { isStaff, publishedOrStaff } from '@/access/lms'

import { changeNoteField, outlineCollections } from './fields'

/**
 * A course: its public page and its outline. The outline is versioned with the
 * course, so reordering it is a draft until the course is published again.
 */
export const Courses: CollectionConfig = {
  slug: 'courses',
  admin: {
    defaultColumns: ['title', 'instructor', '_status', 'updatedAt'],
    group: 'Courses',
    useAsTitle: 'title',
  },
  access: {
    create: isStaff,
    delete: isStaff,
    read: publishedOrStaff,
    update: isStaff,
  },
  versions: { drafts: true, maxPerDoc: 50 },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'slug', useAsSlug: 'title' },
    {
      name: 'instructor',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: { position: 'sidebar' },
    },
    { name: 'summary', type: 'textarea' },
    {
      name: 'outcomes',
      type: 'array',
      labels: { singular: 'Outcome', plural: 'Outcomes' },
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    { name: 'prerequisite', type: 'text' },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    {
      name: 'modules',
      type: 'array',
      labels: { singular: 'Module', plural: 'Modules' },
      fields: [
        { name: 'title', type: 'text', required: true },
        {
          name: 'items',
          type: 'relationship',
          relationTo: [...outlineCollections],
          hasMany: true,
        },
      ],
    },
    changeNoteField,
  ],
}
