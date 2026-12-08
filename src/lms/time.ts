/**
 * The time zone dates are shown in, everywhere in the app. One zone for the
 * whole deployment until people can choose their own.
 */
export const timeZone = process.env.NEXT_PUBLIC_TIME_ZONE || 'America/New_York'

/** Milliseconds `zone` is ahead of UTC at `instant`. */
function zoneOffset(instant: number, zone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(instant))
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  const wall = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return wall - Math.floor(instant / 1000) * 1000
}

/** "2026-12-10T09:14" on the clock in `zone` → the UTC ISO string for that instant. */
export function zonedToUtc(wallClock: string, zone = timeZone) {
  const guess = Date.parse(`${wallClock}Z`)
  let instant = guess - zoneOffset(guess, zone)
  // Recheck once in case the guess and the answer sit either side of a DST change.
  instant = guess - zoneOffset(instant, zone)
  return new Date(instant).toISOString()
}
