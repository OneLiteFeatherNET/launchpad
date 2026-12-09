import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseThreatStats } from '../../layers/threats/utils/parseThreatStats'
import { repoRoot } from '../helpers/sources'

// The fixtures are untyped JSON on purpose: the tests change single fields to break the contract.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Doc = Record<string, any>

function load(name: string): Doc {
  return JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures', name), 'utf8'))
}

/** A fresh copy of the 7-day fixture, so no test changes another test's input. */
function sevenDays(): Doc {
  return load('stats-7d.json')
}

describe('parseThreatStats', () => {
  it.each(['stats-7d.json',
'stats-24h.json',
'stats-30d.json'])('accepts %s', (name) => {
    expect(parseThreatStats(load(name))).not.toBeNull()
  })

  it('accepts uniqueSources of null without rejecting the document', () => {
    const body = load('stats-24h.json')
    expect(body.totals.uniqueSources).toBeNull()
    expect(parseThreatStats(body)).not.toBeNull()
  })

  it('rejects a document without the totals', () => {
    const body = sevenDays()
    delete body.totals
    expect(parseThreatStats(body)).toBeNull()
  })

  it('rejects a count sent as a string', () => {
    const body = sevenDays()
    body.totals.handshakes = '1234'
    expect(parseThreatStats(body)).toBeNull()
  })

  it('rejects a count that is not an integer', () => {
    const body = sevenDays()
    body.totals.loginAttempts = 1.5
    expect(parseThreatStats(body)).toBeNull()
  })

  it('rejects a range the contract does not name', () => {
    const body = sevenDays()
    body.range = '90d'
    expect(parseThreatStats(body)).toBeNull()
  })

  it('rejects a ranking with more than ten entries', () => {
    const body = sevenDays()
    body.topCountries = Array.from({ length: 11 }, (_, i) => ({ key: `C${i}`, count: i }))
    expect(parseThreatStats(body)).toBeNull()
  })

  it('accepts a ranking with exactly ten entries', () => {
    const body = sevenDays()
    body.topCountries = Array.from({ length: 10 }, (_, i) => ({ key: `C${i}`, count: i }))
    expect(parseThreatStats(body)).not.toBeNull()
  })

  it('rejects an unknown top-level key', () => {
    const body = sevenDays()
    body.extra = 1
    expect(parseThreatStats(body)).toBeNull()
  })

  it('rejects an unknown key inside the totals', () => {
    const body = sevenDays()
    body.totals.uniqueIps = 3
    expect(parseThreatStats(body)).toBeNull()
  })

  it('accepts the traffic and rate-limit fields that Strix 1.4.0 sends at the top level', () => {
    const body = sevenDays()
    body.linkCapacityBitsPerSecond = 1_000_000_000
    body.peakBitsPerSecond = 52_000_000
    body.rateLimitedSources = 3
    body.trafficBasis = 'payload_bytes'
    expect(parseThreatStats(body)).not.toBeNull()
  })

  it('accepts the byte totals that Strix 1.4.0 sends inside the totals', () => {
    const body = sevenDays()
    body.totals.bytesIn = 1_048_576
    body.totals.bytesOut = 2_097_152
    expect(parseThreatStats(body)).not.toBeNull()
  })

  it('rejects a top-level key that is neither in the contract nor a Strix 1.4.0 field', () => {
    const body = sevenDays()
    body.surprise = 1
    expect(parseThreatStats(body)).toBeNull()
  })

  it('rejects a value that is not an object at all', () => {
    expect(parseThreatStats(null)).toBeNull()
    expect(parseThreatStats('{}')).toBeNull()
  })
})

describe('parseThreatStats: simulation', () => {
  const withSimulation = (simulation: unknown) => ({ ...sevenDays(), simulation })
  const fixture = () => load('stats-simulation.json').simulation

  it('accepts a document without a simulation key and reads it as null', () => {
    expect(parseThreatStats(sevenDays())?.simulation).toBeNull()
  })

  it('accepts "simulation": null and reads it as null', () => {
    expect(parseThreatStats(withSimulation(null))?.simulation).toBeNull()
  })

  it('accepts the fixture with its values', () => {
    const parsed = parseThreatStats(load('stats-simulation.json'))
    expect(parsed?.simulation?.playersNow).toBe(47)
    expect(parsed?.simulation?.playersPeak).toBe(98)
    expect(parsed?.simulation?.points).toHaveLength(4)
    expect(parsed?.simulation?.interactions).toHaveLength(6)
  })

  it('accepts a playersNow of null while the object is present', () => {
    const body = fixture()
    body.playersNow = null
    expect(parseThreatStats(withSimulation(body))?.simulation?.playersNow).toBeNull()
  })

  it('accepts a point with players of null as a gap', () => {
    const body = fixture()
    body.points[1].players = null
    expect(parseThreatStats(withSimulation(body))?.simulation?.points[1]?.players).toBeNull()
  })

  it('rejects an extra key inside the simulation', () => {
    const body = fixture()
    body.name = 'Steve'
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects a missing key inside the simulation', () => {
    const body = fixture()
    delete body.interactions
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects five interaction entries', () => {
    const body = fixture()
    body.interactions.pop()
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects seven interaction entries', () => {
    const body = fixture()
    body.interactions.push({ key: 'mention', count: 1 })
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects the six interaction keys out of their fixed order', () => {
    const body = fixture()
    ;[body.interactions[0], body.interactions[1]] = [body.interactions[1], body.interactions[0]]
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects an interaction key outside the six named kinds', () => {
    const body = fixture()
    body.interactions[0].key = 'chat'
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects an interaction count sent as a string', () => {
    const body = fixture()
    body.interactions[0].count = '12'
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects a playersPeak that is not an integer count', () => {
    const body = fixture()
    body.playersPeak = '98'
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects a playersNow that is a string', () => {
    const body = fixture()
    body.playersNow = '47'
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects a point whose players is a string', () => {
    const body = fixture()
    body.points[0].players = '52'
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('rejects more than 1000 points', () => {
    const body = fixture()
    body.points = Array.from({ length: 1001 }, (_, i) => ({
      t: `2026-11-28T00:${String(i % 60).padStart(2, '0')}:00Z`,
      players: 1,
    }))
    expect(parseThreatStats(withSimulation(body))).toBeNull()
  })

  it('still rejects an unknown top-level key next to a valid simulation', () => {
    expect(parseThreatStats({ ...withSimulation(fixture()), surprise: 1 })).toBeNull()
  })
})
