import type { AuthStrategy } from 'payload'

import { getAuth, requireEmailVerification } from './auth'

/**
 * Authenticates Payload requests with the Better Auth session.
 *
 * Better Auth owns identity (email, password, sessions); Payload's `users` collection
 * owns everything the app cares about, starting with the role. The first time someone
 * signs in, a Payload user is created for them, or a user an admin already created
 * with their email is linked. The very first user becomes an admin; everyone after
 * that starts as a learner and can be promoted in the admin panel.
 */
export const betterAuthStrategy: AuthStrategy = {
  name: 'better-auth',
  authenticate: async ({ headers, payload }) => {
    const session = await getAuth().api.getSession({ headers })
    if (!session) return { user: null }

    const { id: authId, name } = session.user
    const email = session.user.email.toLowerCase()

    const byAuthId = await payload.find({
      collection: 'users',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      pagination: false,
      where: { authId: { equals: authId } },
    })
    let user = byAuthId.docs[0]

    // Linking by email hands over whatever role that user has, so it needs proof the
    // person owns the address whenever this deployment asks for that proof.
    if (!user && (session.user.emailVerified || !requireEmailVerification)) {
      const byEmail = await payload.find({
        collection: 'users',
        depth: 0,
        limit: 1,
        overrideAccess: true,
        pagination: false,
        where: { email: { equals: email } },
      })
      user = byEmail.docs[0]
    }

    if (!user) {
      const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
      user = await payload.create({
        collection: 'users',
        data: { authId, email, name, role: totalDocs === 0 ? 'admin' : 'learner' },
        overrideAccess: true,
      })
    } else if (user.authId !== authId || user.email !== email || (name && user.name !== name)) {
      user = await payload.update({
        collection: 'users',
        id: user.id,
        data: { authId, email, name: name || user.name },
        overrideAccess: true,
      })
    }

    return { user: { ...user, collection: 'users' } }
  },
}
