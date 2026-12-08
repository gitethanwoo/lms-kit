import config from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

import { getAuth } from '@/auth/auth'
import { safeReturnTo } from '@/auth/returnTo'
import { isMoment } from '@/lms/demo/moments'
import { resolveDemoPath } from '@/lms/demo/paths'
import { demoEnabled, demoPassword, demoPeople, type DemoPerson } from '@/lms/demo/people'
import { applyMoment } from '@/lms/demo/seed'
import { appUrl } from '@/lib/app-url'

/**
 * Demo only (needs LMS_DEMO_PASSWORD): `/demo?moment=graded&as=maya&to=/learning`
 * moves the demo to a moment, signs in as a demo person (`as=visitor` signs
 * out), then opens `to`. The screen index links through here.
 */
export async function GET(request: Request) {
  if (!demoEnabled()) return new NextResponse('Not found', { status: 404 })

  // Changes data on a GET, so only follow links from this site or a typed address.
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') {
    return new NextResponse('Open demo links from the screen index.', { status: 403 })
  }

  const params = new URL(request.url).searchParams
  const payload = await getPayload({ config })
  const moment = params.get('moment')
  if (isMoment(moment)) await applyMoment(payload, moment)

  const to = await resolveDemoPath(payload, safeReturnTo(params.get('to'), '/'))
  const response = NextResponse.redirect(appUrl(to))
  response.headers.set('cache-control', 'no-store')

  const as = params.get('as')
  const auth = getAuth()
  if (as === 'visitor') {
    const { headers } = await auth.api
      .signOut({ headers: request.headers, returnHeaders: true })
      .catch(() => ({ headers: new Headers() }))
    for (const cookie of headers.getSetCookie()) response.headers.append('set-cookie', cookie)
  } else if (as && as in demoPeople) {
    const { headers } = await auth.api.signInEmail({
      body: { email: demoPeople[as as DemoPerson].email, password: demoPassword() as string },
      headers: request.headers,
      returnHeaders: true,
    })
    for (const cookie of headers.getSetCookie()) response.headers.append('set-cookie', cookie)
  }
  return response
}
