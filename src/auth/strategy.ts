import type { AuthStrategy } from 'payload'

import { getVerifiedSession } from './session'

/**
 * Authenticates Payload requests with the WorkOS AuthKit session.
 *
 * The first time a WorkOS user is seen, a Payload user is created for them (or an
 * existing user with the same email is linked). The very first user becomes an admin;
 * everyone after that starts as a learner and can be promoted in the admin panel.
 */
export const workosStrategy: AuthStrategy = {
  name: 'workos',
  authenticate: async ({ headers, payload }) => {
    const session = await getVerifiedSession(headers)
    if (!session) return { user: null }

    const { user: workosUser } = session
    const name = [workosUser.firstName, workosUser.lastName].filter(Boolean).join(' ') || null
    const email = workosUser.email.toLowerCase()

    const existing = await payload.find({
      collection: 'users',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      pagination: false,
      where: {
        or: [{ workosId: { equals: workosUser.id } }, { email: { equals: email } }],
      },
    })

    let user = existing.docs[0]

    if (!user) {
      const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
      user = await payload.create({
        collection: 'users',
        data: { email, name, role: totalDocs === 0 ? 'admin' : 'learner', workosId: workosUser.id },
        overrideAccess: true,
      })
    } else if (user.workosId !== workosUser.id || user.email !== email || (name && user.name !== name)) {
      user = await payload.update({
        collection: 'users',
        id: user.id,
        data: { email, name: name ?? user.name, workosId: workosUser.id },
        overrideAccess: true,
      })
    }

    return { user: { ...user, collection: 'users' } }
  },
}
