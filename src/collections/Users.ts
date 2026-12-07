import type { CollectionConfig } from 'payload'

import { hasRole, isAdmin, isAdminField, isAdminOrSelf } from '@/access/roles'
import { betterAuthStrategy } from '@/auth/strategy'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    defaultColumns: ['name', 'email', 'role'],
    useAsTitle: 'email',
  },
  access: {
    // Only staff use the Payload admin panel. Learners use the learning app.
    admin: ({ req }) => hasRole(req.user, 'admin', 'instructor'),
    // People sign up through Better Auth and get a user here on first sign-in. Admins
    // can also create a user ahead of time to give someone a role before they join.
    create: isAdmin,
    delete: isAdmin,
    read: isAdminOrSelf,
    update: isAdminOrSelf,
  },
  auth: {
    disableLocalStrategy: true,
    strategies: [betterAuthStrategy],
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
      name: 'authId',
      type: 'text',
      label: 'Better Auth user ID',
      index: true,
      unique: true,
      admin: { readOnly: true, position: 'sidebar' },
      access: { update: () => false },
    },
  ],
  versions: false,
}
