import type { CollectionConfig } from 'payload'

import { isStaff } from '@/access/lms'

import { courseField } from './fields'

/** A message to a course's learners. Publishing it posts it. */
export const Announcements: CollectionConfig = {
  slug: 'announcements',
  admin: {
    defaultColumns: ['subject', 'course', '_status', 'postedAt'],
    group: 'Teaching',
    useAsTitle: 'subject',
  },
  access: {
    create: isStaff,
    delete: isStaff,
    read: isStaff,
    update: isStaff,
  },
  versions: { drafts: true, maxPerDoc: 10 },
  fields: [
    { name: 'subject', type: 'text', required: true },
    courseField,
    { name: 'message', type: 'textarea', required: true },
    {
      name: 'audience',
      type: 'select',
      defaultValue: 'all-enrolled',
      required: true,
      options: [{ label: 'Everyone enrolled', value: 'all-enrolled' }],
    },
    { name: 'linkedAssignment', type: 'relationship', relationTo: 'assignments' },
    {
      name: 'postedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, position: 'sidebar', readOnly: true },
      hooks: {
        // Set once, the first time the announcement is published.
        beforeChange: [
          ({ siblingData, value }) =>
            value ?? (siblingData._status === 'published' ? new Date().toISOString() : undefined),
        ],
      },
    },
  ],
}
