/** The app's public origin, read at runtime so one image can serve any environment. */
export function appOrigin(): string {
  return (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '')
}

export function appUrl(path = '/'): string {
  return `${appOrigin()}${path.startsWith('/') ? path : `/${path}`}`
}
