/** Next.js page props for a route with params. */
export type ScreenProps<Params extends Record<string, string> = Record<string, never>> = {
  params: Promise<Params>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** First value of a search param. */
export function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}
