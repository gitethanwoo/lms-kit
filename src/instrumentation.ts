/**
 * Runs once when the Next.js server starts.
 *
 * The worker service starts Payload immediately instead of on its first request (it gets
 * no traffic), which applies pending migrations and starts the job queue cron.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.LMS_ROLE !== 'worker') return

  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  await getPayload({ config })
}
