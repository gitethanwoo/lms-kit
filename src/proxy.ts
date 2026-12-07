import { authkit, handleAuthkitHeaders } from '@workos-inc/authkit-nextjs'
import type { NextRequest } from 'next/server'

import { safeReturnTo } from '@/auth/returnTo'
import { appUrl, workosRedirectUri } from '@/lib/app-url'

/**
 * Keeps the AuthKit session fresh on every request and routes Payload's own
 * login and logout screens to WorkOS, since local email/password auth is disabled.
 */
export default async function proxy(request: NextRequest) {
  const { headers } = await authkit(request, { redirectUri: workosRedirectUri() })
  const { pathname, searchParams } = request.nextUrl

  if (pathname === '/admin/login') {
    const returnTo = safeReturnTo(searchParams.get('redirect'), '/admin')
    return handleAuthkitHeaders(request, headers, {
      redirect: appUrl(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`),
    })
  }

  if (pathname === '/admin/logout' || pathname === '/admin/logout-inactivity') {
    return handleAuthkitHeaders(request, headers, { redirect: appUrl('/sign-out') })
  }

  return handleAuthkitHeaders(request, headers)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|health|api/media/file).*)'],
}
