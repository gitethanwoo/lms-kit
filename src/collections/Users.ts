import type { CollectionConfig } from 'payload'

import { hasRole, isAdmin, isAdminField, isAdminOrSelf } from '@/access/roles'
import { workosStrategy } from '@/auth/strategy'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    defaultColumns: ['name', 'email', 'role'],
    useAsTitle: 'email',
  },
  access: {
    // Only staff use the Payload admin panel. Learners use the learning app.
    admin: ({ req }) => hasRole(req.user, 'admin', 'instructor'),
    // Accounts are created by the WorkOS strategy on first sign-in.
    create: isAdmin,
    delete: isAdmin,
    read: isAdminOrSelf,
    update: isAdminOrSelf,
  },
  auth: {
    disableLocalStrategy: true,
    strategies: [workosStrategy],
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      index: true,
      required: true,
      unique: true,
      access: { update: isAdminField },
    },
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'learner',
      required: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Instructor', value: 'instructor' },
        { label: 'Learner', value: 'learner' },
      ],
      access: { update: isAdminField },
      saveToJWT: true,
    },
    {
      name: 'workosId',
      type: 'text',
      index: true,
      unique: true,
      admin: { readOnly: true, position: 'sidebar' },
      access: { update: () => false },
    },
  ],
  versions: false,
}
