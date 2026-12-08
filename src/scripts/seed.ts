import config from '@payload-config'
import { getPayload } from 'payload'

import { migrateAuthSchema } from '@/auth/migrate'
import { resolveMoment } from '@/lms/demo/moments'
import { seedDemo } from '@/lms/demo/seed'

/**
 * Rebuilds the demo courses and people. `pnpm seed [moment]`, for example
 * `pnpm seed graded`. Needs LMS_DEMO_PASSWORD; demo people sign in with it.
 */
const moment = resolveMoment(process.argv[2])
await migrateAuthSchema()
const payload = await getPayload({ config })
await seedDemo(payload, moment)
payload.logger.info(`Seeded the demo at "${moment}".`)
process.exit(0)
