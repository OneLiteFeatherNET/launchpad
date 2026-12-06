import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseThreatMap } from '../../layers/threats/utils/parseMap'
import { repoRoot } from '../helpers/sources'

/** The GET /v1/map?range=24h document: exact keys, and one bad point rejects the whole document. */
const load = (name: string) => JSON.parse(readFileSync(join(repoRoot, `tests/threats/fixtures/${name}`), 'utf8')) as Record<string, unknown>
const valid = load('map-24h.json')
const empty = load('map-24h-empty.json')
const point = (overrides: Record<string, unknown> = {}) => ({
  lat: 10.5, lon: 20.5, bots: 4, sessions: 9, lastSeen: '2026-12-06T11:50:00Z', ...overrides,
})
const doc = (points: unknown[]) => ({ generatedAt: '2026-12-06T12:00:00Z', range: '24h', points })

describe('parseThreatMap', () => {
  it('accepts the valid document with two points', () => {
    expect(parseThreatMap(valid)?.points).toHaveLength(2)
  })

  it('accepts an empty points list', () => {
    expect(parseThreatMap(empty)?.points).toEqual([])
  })

  it('rejects a document with a null coordinate in one point', () => {
    expect(parseThreatMap(doc([point(), point({ lat: null })]))).toBeNull()
  })

  it('rejects a point with an ip key', () => {
    expect(parseThreatMap(doc([point({ ip: '198.51.100.1' })]))).toBeNull()
  })

  it('rejects an unknown top-level key', () => {
    expect(parseThreatMap({ ...valid, extra: 1 })).toBeNull()
  })

  it('rejects a range other than 24h', () => {
    expect(parseThreatMap({ ...valid, range: '7d' })).toBeNull()
  })

  it('rejects more than 500 points', () => {
    expect(parseThreatMap(doc(Array.from({ length: 501 }, () => point())))).toBeNull()
  })

  it('accepts exactly 500 points', () => {
    expect(parseThreatMap(doc(Array.from({ length: 500 }, () => point())))).not.toBeNull()
  })

  it('rejects a lastSeen that is not a timestamp', () => {
    expect(parseThreatMap(doc([point({ lastSeen: 'yesterday' })]))).toBeNull()
  })

  it('rejects a latitude outside its range', () => {
    expect(parseThreatMap(doc([point({ lat: 91 })]))).toBeNull()
  })

  it('rejects a longitude outside its range', () => {
    expect(parseThreatMap(doc([point({ lon: -181 })]))).toBeNull()
  })
})
