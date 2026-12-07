import { headers as getHeaders } from 'next/headers.js'
import { getPayload } from 'payload'

import config from '@/payload.config'

/** The signed-in Payload user for a server component, or null. */
export async function getCurrentUser() {
  // Read headers first: it marks the page as dynamic, so `next build` never tries to
  // prerender it and reach the database.
  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })
  return user
}
