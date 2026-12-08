import type { CollectionConfig } from 'payload'

import { isStaff } from '@/access/lms'

/** Who teaches a course, and what they may do in it. */
export const CourseTeam: CollectionConfig = {
  slug: 'course-team',
  labels: { singular: 'Team member', plural: 'Course team' },
  admin: { defaultColumns: ['course', 'member', 'role'], group: 'Teaching' },
  access: {
    create: isStaff,
    delete: isStaff,
    read: isStaff,
    update: isStaff,
  },
  indexes: [{ fields: ['course', 'member'], unique: true }],
  fields: [
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true },
    { name: 'member', type: 'relationship', relationTo: 'users', required: true, index: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      options: [
        { label: 'Instructor', value: 'instructor' },
        { label: 'Editor', value: 'editor' },
        { label: 'Grader', value: 'grader' },
      ],
    },
  ],
}
