const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * "3 minutes ago" for a moment in the past, computed from the `now` the caller
 * passes in. A duration has no time zone, so none is involved. Under a minute,
 * and for a moment in the future (clock skew), the caller's `justNow` text is used.
 */
export function relativeTime(
  value: string | number,
  now: number,
  locale: string,
  justNow: string,
): string {
  const then = typeof value === 'string' ? Date.parse(value) : value
  const elapsed = now - then
  if (!Number.isFinite(elapsed) || elapsed < MINUTE) return justNow
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'always' })
  if (elapsed < HOUR) return format.format(-Math.floor(elapsed / MINUTE), 'minute')
  if (elapsed < DAY) return format.format(-Math.floor(elapsed / HOUR), 'hour')
  if (elapsed < 30 * DAY) return format.format(-Math.floor(elapsed / DAY), 'day')
  if (elapsed < 365 * DAY) return format.format(-Math.floor(elapsed / (30 * DAY)), 'month')
  return format.format(-Math.floor(elapsed / (365 * DAY)), 'year')
}
