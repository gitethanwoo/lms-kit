import { getSignInUrl } from '@workos-inc/authkit-nextjs'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'

import { safeReturnTo } from '@/auth/returnTo'
import { workosRedirectUri } from '@/lib/app-url'

export async function GET(request: NextRequest) {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get('returnTo'))
  redirect(await getSignInUrl({ redirectUri: workosRedirectUri(), returnTo }))
}
