/**
 * Runs once when the Next.js server starts.
 *
 * The worker service applies Better Auth's schema, then starts Payload immediately
 * instead of on its first request (it gets no traffic), which applies Payload's pending
 * migrations, starts the job queue cron and reads the media events queue. In development the auth schema is applied
 * here too, since Payload pushes its own schema in dev.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const isWorker = process.env.LMS_ROLE === 'worker'
  if (!isWorker && process.env.NODE_ENV !== 'development') return

  const { migrateAuthSchema } = await import('@/auth/migrate')
  await migrateAuthSchema()

  if (!isWorker) return
  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })

  // Finished and failed video encodes and captions come back on a queue.
  const { startMediaEvents } = await import('@/media/events')
  startMediaEvents(payload)
}
