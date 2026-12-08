import { resolveMoment, type Moment } from './demo/moments'

/** Next.js page props for a route with params. */
export type ScreenProps<Params extends Record<string, string> = Record<string, never>> = {
  params: Promise<Params>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** First value of a search param. */
export function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

/**
 * The demo moment a screen shows: `?moment=` if given, else the point the
 * screen depicts in the atlas.
 */
export async function momentFrom(
  searchParams: ScreenProps['searchParams'],
  fallback?: Moment,
): Promise<Moment> {
  return resolveMoment((await searchParams).moment, fallback)
}
