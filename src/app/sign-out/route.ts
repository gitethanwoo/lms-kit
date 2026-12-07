import { NextResponse } from 'next/server'

import { getAuth } from '@/auth/auth'
import { appUrl } from '@/lib/app-url'

// Payload's logout button lands here (the proxy redirects /admin/logout), as does the
// app's own sign-out link.
export async function GET(request: Request) {
  const response = NextResponse.redirect(appUrl('/'))

  try {
    const { headers } = await getAuth().api.signOut({
      headers: request.headers,
      returnHeaders: true,
    })
    for (const cookie of headers.getSetCookie()) response.headers.append('set-cookie', cookie)
  } catch {
    // No session to end: already signed out.
  }

  return response
}
