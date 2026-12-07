import { describe, expect, it } from 'vitest'
import { globeMapState } from '../../layers/threats/utils/globeState'
import type { RequestOutcome, ThreatMap } from '../../layers/threats/types'

const map: ThreatMap = {
  generatedAt: '2026-12-06T12:00:00Z',
  range: '24h',
  points: [{ lat: 10.5, lon: 20.5, bots: 1, sessions: 1, lastSeen: '2026-12-06T11:50:00Z' }],
}
const empty: ThreatMap = { ...map, points: [] }

describe('globeMapState', () => {
  it('is loading while the request is pending', () => {
    expect(globeMapState({ kind: 'pending' })).toBe('loading')
  })

  it('is empty for a map without points', () => {
    expect(globeMapState({ kind: 'success', value: empty })).toBe('empty')
  })

  it('is empty for a 404 from the map endpoint', () => {
    const outcome: RequestOutcome<ThreatMap> = { kind: 'failure', reason: 'http', status: 404 }
    expect(globeMapState(outcome)).toBe('empty')
  })

  it('is unavailable for a network failure', () => {
    expect(globeMapState({ kind: 'failure', reason: 'network' })).toBe('unavailable')
  })

  it('is unavailable for a server error', () => {
    expect(globeMapState({ kind: 'failure', reason: 'http', status: 503 })).toBe('unavailable')
  })

  it('is unavailable for a malformed document', () => {
    expect(globeMapState({ kind: 'failure', reason: 'invalid' })).toBe('unavailable')
  })

  it('is ready for a map with points', () => {
    expect(globeMapState({ kind: 'success', value: map })).toBe('ready')
  })
})
