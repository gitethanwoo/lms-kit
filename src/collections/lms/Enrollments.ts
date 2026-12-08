import type { CollectionConfig } from 'payload'

import { isStaff, staffOrSelf } from '@/access/lms'

import { outlineCollections } from './fields'

/** A learner's place in a course: invited or enrolled, and how far they have got. */
export const Enrollments: CollectionConfig = {
  slug: 'enrollments',
  admin: { defaultColumns: ['course', 'learner', 'email', 'status'], group: 'Teaching' },
  access: {
    create: isStaff,
    delete: isStaff,
    read: staffOrSelf('learner'),
    update: isStaff,
  },
  indexes: [{ fields: ['course', 'learner'], unique: true }],
  fields: [
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true },
    {
      name: 'learner',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      admin: { description: 'Empty until an invited person signs up.' },
    },
    { name: 'email', type: 'email', admin: { description: 'Where the invitation went.' } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'enrolled',
      required: true,
      options: [
        { label: 'Enrolled', value: 'enrolled' },
        { label: 'Invited', value: 'invited' },
      ],
    },
    {
      name: 'completed',
      type: 'relationship',
      relationTo: [...outlineCollections],
      hasMany: true,
    },
    {
      name: 'current',
      type: 'group',
      admin: { description: 'Where the learner is now.' },
      fields: [
        { name: 'item', type: 'relationship', relationTo: [...outlineCollections] },
        { name: 'positionSeconds', type: 'number', min: 0 },
      ],
    },
    { name: 'completedAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
