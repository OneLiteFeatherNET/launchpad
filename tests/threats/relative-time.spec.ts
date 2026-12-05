import { describe, expect, it } from 'vitest'
import { formatInstant } from '../../layers/base/utils/formatDate'
import { relativeTime } from '../../layers/threats/utils/relativeTime'

const NOW = Date.parse('2026-12-05T12:00:00Z')

describe('relativeTime', () => {
  it('reads "just now" for a value under a minute old', () => {
    expect(relativeTime('2026-12-05T11:59:30Z', NOW, 'en', 'just now')).toBe('just now')
  })

  it('treats a value in the future as just now, so clock skew never reads as an error', () => {
    expect(relativeTime('2026-12-05T12:00:30Z', NOW, 'en', 'just now')).toBe('just now')
  })

  it('reads three minutes in English', () => {
    expect(relativeTime('2026-12-05T11:57:00Z', NOW, 'en', 'just now')).toBe('3 minutes ago')
  })

  it('reads two hours in English', () => {
    expect(relativeTime('2026-12-05T10:00:00Z', NOW, 'en', 'just now')).toBe('2 hours ago')
  })

  it('reads three minutes in German', () => {
    expect(relativeTime('2026-12-05T11:57:00Z', NOW, 'de', 'gerade eben')).toBe('vor 3 Minuten')
  })

  it('reads two hours in German', () => {
    expect(relativeTime('2026-12-05T10:00:00Z', NOW, 'de', 'gerade eben')).toBe('vor 2 Stunden')
  })

  it('depends only on the injected now and not on the machine clock', () => {
    const later = NOW + 3 * 60_000
    expect(relativeTime('2026-12-05T11:57:00Z', later, 'en', 'just now')).toBe('6 minutes ago')
  })
})

describe('absolute times use the Europe/Berlin zone', () => {
  const options = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const

  it('shows 13:00 in December for 12:00 UTC', () => {
    expect(formatInstant('2026-12-05T12:00:00Z', 'de', options)).toBe('13:00')
  })

  it('shows 14:00 in June for 12:00 UTC', () => {
    expect(formatInstant('2026-06-05T12:00:00Z', 'de', options)).toBe('14:00')
  })
})
