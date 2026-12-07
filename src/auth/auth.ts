import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'
import { PostgresDialect } from 'kysely'
import { Pool } from 'pg'

import { appOrigin } from '@/lib/app-url'
import { sendEmailInBackground } from '@/lib/email'

/**
 * Better Auth keeps its tables in their own Postgres schema, `auth`, so Payload's
 * schema push and migrations never see them.
 */
export const AUTH_SCHEMA = 'auth'

/** On AWS this is on once SES can send; locally the links are printed to the server log. */
export const requireEmailVerification = process.env.AUTH_REQUIRE_EMAIL_VERIFICATION === 'true'

function createAuth() {
  return betterAuth({
    appName: 'Folio',
    baseURL: appOrigin(),
    database: {
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString: process.env.DATABASE_URL, max: 5 }),
      }),
      schemaName: AUTH_SCHEMA,
      type: 'postgres',
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ url, user }) => {
        sendEmailInBackground({
          subject: 'Reset your Folio password',
          text: `Open this link to choose a new password:\n\n${url}\n\nIf you didn't ask for this, you can ignore this email.`,
          to: user.email,
        })
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      sendOnSignUp: requireEmailVerification,
      sendVerificationEmail: async ({ url, user }) => {
        sendEmailInBackground({
          subject: 'Confirm your email for Folio',
          text: `Open this link to confirm your email address:\n\n${url}`,
          to: user.email,
        })
      },
    },
    // Several web tasks run at once on AWS, so rate-limit counters live in the database.
    rateLimit: { storage: 'database' },
    secret: process.env.BETTER_AUTH_SECRET,
    session: {
      // Payload checks the session on every request; this saves a query for five minutes.
      // The cost: a revoked session keeps working on other devices for up to that long.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    // Must stay last: lets server actions and route handlers set auth cookies.
    plugins: [nextCookies()],
  })
}

export type Auth = ReturnType<typeof createAuth>

let instance: Auth | undefined

/** Created on first use, so `next build` never needs the database URL or secret. */
export function getAuth(): Auth {
  instance ??= createAuth()
  return instance
}
