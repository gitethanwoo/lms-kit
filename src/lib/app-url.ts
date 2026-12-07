/**
 * The public URL of the app, read at runtime.
 *
 * Deliberately not a NEXT_PUBLIC_ variable: those are baked in at build time, and the
 * same Docker image runs in every environment. Behind CloudFront the request's own host
 * is not reliable, so absolute URLs are built from this value.
 */
export function appUrl(path = '/'): string {
  const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export const workosRedirectUri = () => appUrl('/auth/callback')
