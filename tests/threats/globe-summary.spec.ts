import { describe, expect, it } from 'vitest'
import { summarizeGlobe } from '../../layers/threats/utils/globeSummary'
import type { ThreatMapPoint } from '../../layers/threats/types'

const NOW = Date.parse('2026-12-06T12:00:00Z')
const point = (lat: number, ago = 0): ThreatMapPoint => ({
  lat, lon: 20.5, bots: 1, sessions: 1, lastSeen: new Date(NOW - ago).toISOString(),
})
const countries = [
  { key: 'DE', count: 5 },
{ key: 'NL', count: 9 },
{ key: 'FI', count: 2 },
{ key: 'US', count: 7 },
]

describe('summarizeGlobe', () => {
  it('counts the locations seen in the last 24 hours', () => {
    const summary = summarizeGlobe({
 now: NOW, points: [point(1),
point(2, 3_600_000),
point(3, 90_000_000)], liveArcs: 0, countries
})
    expect(summary.locations).toBe(2)
  })

  it('counts the live arcs', () => {
    expect(summarizeGlobe({ now: NOW, points: [], liveArcs: 4, countries }).liveArcs).toBe(4)
  })

  it('gives the three countries with the most bots, in order', () => {
    const summary = summarizeGlobe({ now: NOW, points: [], liveArcs: 0, countries })
    expect(summary.topCountries.map(entry => entry.key)).toEqual(['NL',
'US',
'DE'])
  })

  it('states zero locations for the empty state', () => {
    const summary = summarizeGlobe({ now: NOW, points: [], liveArcs: 0, countries: [] })
    expect(summary).toEqual({ locations: 0, liveArcs: 0, topCountries: [] })
  })

  it('carries no address-like field', () => {
    const summary = summarizeGlobe({ now: NOW, points: [point(1)], liveArcs: 1, countries })
    expect(JSON.stringify(summary)).not.toMatch(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/)
    expect(Object.keys(summary).sort()).toEqual(['liveArcs',
'locations',
'topCountries'])
  })
})
