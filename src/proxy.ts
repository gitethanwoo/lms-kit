import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

import { safeReturnTo } from '@/auth/returnTo'
import { appUrl } from '@/lib/app-url'

export default function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl

  // Payload's local email/password auth is disabled, so its own login and logout
  // screens hand off to the app's Better Auth pages.
  if (pathname === '/admin/login') {
    const returnTo = safeReturnTo(searchParams.get('redirect'), '/admin')
    return NextResponse.redirect(appUrl(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`))
  }
  if (pathname.startsWith('/admin/logout')) return NextResponse.redirect(appUrl('/sign-out'))

  // A quick check for the session cookie, to send visitors to sign in with a way back.
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(
      appUrl(`/sign-in?returnTo=${encodeURIComponent(`${pathname}${search}`)}`),
    )
  }
  return NextResponse.next()
}

// Must be static. The workspaces after the admin routes need a signed-in person;
// their pages check the session properly.
export const config = {
  matcher: [
    '/admin/login',
    '/admin/logout',
    '/admin/logout-inactivity',
    '/teach',
    '/teach/:path*',
    '/learning',
    '/learning/:path*',
    '/assignments',
    '/assignments/:path*',
    '/feedback',
    '/feedback/:path*',
  ],
}
