import { getMigrations } from 'better-auth/db/migration'

import { getAuth } from './auth'

/** Creates or extends Better Auth's tables. Additive only: it never drops anything. */
export async function migrateAuthSchema(): Promise<void> {
  const { runMigrations, toBeAdded, toBeCreated } = await getMigrations(getAuth().options)
  if (toBeCreated.length === 0 && toBeAdded.length === 0) return

  await runMigrations()
  console.info(
    `[auth] migrated: ${[...toBeCreated, ...toBeAdded].map((change) => change.table).join(', ')}`,
  )
}
