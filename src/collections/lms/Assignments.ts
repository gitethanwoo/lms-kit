import type { CollectionConfig } from 'payload'

import { isStaff } from '@/access/lms'

import { courseField, courseSlugField, perCourseSlugIndex } from './fields'

/**
 * An assignment. The rubric is versioned with it: learners are graded against
 * the published rubric while a changed one waits in a draft.
 */
export const Assignments: CollectionConfig = {
  slug: 'assignments',
  admin: {
    defaultColumns: ['title', 'course', 'dueAt', '_status'],
    group: 'Courses',
    useAsTitle: 'title',
  },
  access: {
    create: isStaff,
    delete: isStaff,
    read: isStaff,
    update: isStaff,
  },
  indexes: perCourseSlugIndex,
  versions: { drafts: true, maxPerDoc: 50 },
  fields: [
    { name: 'title', type: 'text', required: true },
    courseSlugField,
    courseField,
    { name: 'prompt', type: 'textarea', required: true },
    { name: 'requirement', type: 'text', admin: { description: 'For example, "One photograph".' } },
    { name: 'accepts', type: 'text', admin: { description: 'For example, "JPG or PNG".' } },
    {
      name: 'revisions',
      type: 'select',
      defaultValue: 'when-requested',
      required: true,
      options: [
        { label: 'When the instructor asks', value: 'when-requested' },
        { label: 'Never', value: 'never' },
      ],
    },
    {
      name: 'dueAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, position: 'sidebar' },
    },
    {
      name: 'rubric',
      type: 'array',
      labels: { singular: 'Criterion', plural: 'Rubric' },
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'points', type: 'number', min: 0, required: true },
      ],
    },
  ],
}
