import { NextResponse, type NextRequest } from 'next/server'

import { safeReturnTo } from '@/auth/returnTo'
import { appUrl } from '@/lib/app-url'

/**
 * Payload's local email/password auth is disabled, so its own login and logout screens
 * hand off to the app's Better Auth pages.
 */
export default function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  if (pathname === '/admin/login') {
    const returnTo = safeReturnTo(searchParams.get('redirect'), '/admin')
    return NextResponse.redirect(appUrl(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`))
  }

  return NextResponse.redirect(appUrl('/sign-out'))
}

export const config = {
  matcher: ['/admin/login', '/admin/logout', '/admin/logout-inactivity'],
}
