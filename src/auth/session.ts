import { unsealData } from 'iron-session'
import { createRemoteJWKSet, jwtVerify } from 'jose'

/**
 * Reads and verifies the AuthKit session for a request, from the plain request headers.
 *
 * Payload auth strategies only receive headers, so this cannot rely on `withAuth()`
 * (which needs the Next.js request scope). It prefers the session the AuthKit proxy
 * forwards in `x-workos-session` (already refreshed, if the token was about to expire)
 * and falls back to the `wos-session` cookie. Both are sealed with WORKOS_COOKIE_PASSWORD,
 * and the access token inside is verified against the WorkOS JWKS.
 */

export interface WorkOSSessionUser {
  id: string
  email: string
  firstName?: string | null
  lastName?: string | null
}

export interface VerifiedSession {
  user: WorkOSSessionUser
  sessionId: string
  organizationId?: string
}

interface SealedSession {
  accessToken?: string
  user?: WorkOSSessionUser
}

const SESSION_HEADER = 'x-workos-session'
const ALLOWED_ALGORITHMS = ['RS256', 'ES256', 'ES384', 'ES512', 'EdDSA']

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined

function getJWKS() {
  if (!jwks) {
    const host = process.env.WORKOS_API_HOSTNAME || 'api.workos.com'
    jwks = createRemoteJWKSet(new URL(`https://${host}/sso/jwks/${process.env.WORKOS_CLIENT_ID}`))
  }
  return jwks
}

function readCookie(headers: Headers, name: string): string | undefined {
  const raw = headers.get('cookie')
  if (!raw) return undefined
  for (const part of raw.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    if (part.slice(0, index).trim() === name) {
      return decodeURIComponent(part.slice(index + 1).trim())
    }
  }
  return undefined
}

export async function getVerifiedSession(headers: Headers): Promise<VerifiedSession | null> {
  const password = process.env.WORKOS_COOKIE_PASSWORD
  if (!password || !process.env.WORKOS_CLIENT_ID) return null

  const sealed =
    headers.get(SESSION_HEADER) ??
    readCookie(headers, process.env.WORKOS_COOKIE_NAME || 'wos-session')
  if (!sealed) return null

  let session: SealedSession
  try {
    session = await unsealData<SealedSession>(sealed, { password })
  } catch {
    return null
  }
  if (!session.accessToken || !session.user?.id || !session.user.email) return null

  try {
    const issuer = process.env.WORKOS_ISSUER?.split(',').map((value) => value.trim())
    const { payload } = await jwtVerify(session.accessToken, getJWKS(), {
      algorithms: ALLOWED_ALGORITHMS,
      ...(issuer ? { issuer } : {}),
    })
    // The token must belong to the user stored alongside it in the session.
    if (payload.sub !== session.user.id || typeof payload.sid !== 'string') return null

    return {
      user: session.user,
      sessionId: payload.sid,
      organizationId: typeof payload.org_id === 'string' ? payload.org_id : undefined,
    }
  } catch {
    // Expired or invalid. The AuthKit proxy refreshes sessions before they expire,
    // so an expired token here means the session is gone.
    return null
  }
}
