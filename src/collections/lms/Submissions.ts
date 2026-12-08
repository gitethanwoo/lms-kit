import type { CollectionConfig } from 'payload'

import { isStaff, staffOrSelf } from '@/access/lms'

/**
 * One learner's work on one assignment: an unsent draft, every attempt they
 * handed in, and the review each attempt received. Learners read their own
 * through the API; every change goes through the app.
 */
export const Submissions: CollectionConfig = {
  slug: 'submissions',
  admin: {
    defaultColumns: ['assignment', 'learner', 'status', 'updatedAt'],
    group: 'Teaching',
  },
  access: {
    create: isStaff,
    delete: isStaff,
    read: staffOrSelf('learner'),
    update: isStaff,
  },
  indexes: [{ fields: ['assignment', 'learner'], unique: true }],
  fields: [
    {
      name: 'assignment',
      type: 'relationship',
      relationTo: 'assignments',
      required: true,
      index: true,
    },
    { name: 'learner', type: 'relationship', relationTo: 'users', required: true, index: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'not-started',
      required: true,
      options: [
        { label: 'Not started', value: 'not-started' },
        { label: 'Draft', value: 'draft' },
        { label: 'Submitted', value: 'submitted' },
        { label: 'Revision requested', value: 'revision-requested' },
        { label: 'Resubmitted', value: 'resubmitted' },
        { label: 'Graded', value: 'graded' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'draft',
      type: 'group',
      admin: { description: 'Work the learner has saved but not sent.' },
      fields: [
        { name: 'file', type: 'upload', relationTo: 'submission-files' },
        { name: 'note', type: 'textarea' },
        { name: 'savedAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    {
      name: 'attempts',
      type: 'array',
      fields: [
        { name: 'number', type: 'number', required: true },
        { name: 'file', type: 'upload', relationTo: 'submission-files', required: true },
        { name: 'note', type: 'textarea' },
        {
          name: 'submittedAt',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'review',
          type: 'group',
          fields: [
            { name: 'reviewer', type: 'relationship', relationTo: 'users' },
            { name: 'at', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
            {
              name: 'outcome',
              type: 'select',
              options: [
                { label: 'Revision requested', value: 'revision-requested' },
                { label: 'Graded', value: 'graded' },
              ],
            },
            {
              name: 'scores',
              type: 'array',
              fields: [
                {
                  name: 'criterion',
                  type: 'text',
                  required: true,
                  admin: { description: 'The rubric row this score is for.' },
                },
                { name: 'score', type: 'number', min: 0, required: true },
              ],
            },
            { name: 'feedback', type: 'textarea' },
          ],
        },
      ],
    },
    {
      name: 'extension',
      type: 'group',
      admin: { description: 'An individual deadline for this learner.' },
      fields: [
        {
          name: 'until',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        { name: 'reason', type: 'text' },
        { name: 'grantedBy', type: 'relationship', relationTo: 'users' },
      ],
    },
  ],
}
