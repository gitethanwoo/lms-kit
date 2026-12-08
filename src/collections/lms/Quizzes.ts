import type { CollectionConfig } from 'payload'

import { isStaff } from '@/access/lms'

import { courseField, courseSlugField, perCourseSlugIndex } from './fields'

/** A quiz. Its answers stay on the server: learners never read this collection directly. */
export const Quizzes: CollectionConfig = {
  slug: 'quizzes',
  admin: {
    defaultColumns: ['title', 'course', '_status', 'updatedAt'],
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
    { name: 'attemptsAllowed', type: 'number', defaultValue: 2, min: 1, required: true },
    {
      name: 'passMark',
      type: 'number',
      min: 0,
      required: true,
      admin: { description: 'Correct answers needed to pass.' },
    },
    { name: 'showExplanations', type: 'checkbox', defaultValue: true },
    {
      name: 'questions',
      type: 'array',
      labels: { singular: 'Question', plural: 'Questions' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'prompt', type: 'textarea', required: true },
        { name: 'image', type: 'upload', relationTo: 'media' },
        {
          name: 'choices',
          type: 'array',
          minRows: 2,
          fields: [
            { name: 'text', type: 'text', required: true },
            { name: 'correct', type: 'checkbox', defaultValue: false },
          ],
        },
        { name: 'explanation', type: 'textarea' },
      ],
    },
  ],
}
