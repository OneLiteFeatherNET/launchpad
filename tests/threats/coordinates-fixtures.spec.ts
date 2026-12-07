import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * The coordinate fixtures stand in for Strix rows that carry, lack or null their
 * location. They use the contract keys only and documentation coordinates.
 */
const FIXTURE = join(repoRoot, 'tests/threats/fixtures/bot-coordinates.json')
const MAP_FIXTURE = join(repoRoot, 'tests/threats/fixtures/map-24h.json')

const ROW_KEYS = [
  'ip',
'asn',
'asOrg',
'country',
'firstSeen',
'lastSeen',
'sessions',
  'maxStage',
'lastBrand',
'usernames',
'lat',
'lon',
]
const ROW_KEYS_WITHOUT_COORDINATES = ROW_KEYS.filter(key => key !== 'lat' && key !== 'lon')

const load = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, Record<string, unknown>>

describe('coordinate fixtures', () => {
  const fixture = load(FIXTURE)

  it('has a row with numeric coordinates', () => {
    const row = fixture.withCoordinates!
    expect(typeof row.lat).toBe('number')
    expect(typeof row.lon).toBe('number')
  })

  it('has a row with null coordinates', () => {
    const row = fixture.nullCoordinates!
    expect(row.lat).toBeNull()
    expect(row.lon).toBeNull()
  })

  it('has a row without any coordinate key', () => {
    const row = fixture.noCoordinateKeys!
    expect(Object.hasOwn(row, 'lat')).toBe(false)
    expect(Object.hasOwn(row, 'lon')).toBe(false)
  })

  it('uses only contract keys in every row', () => {
    for (const row of Object.values(fixture)) {
      for (const key of Object.keys(row!)) expect(ROW_KEYS).toContain(key)
    }
    const keys = Object.keys(fixture.noCoordinateKeys!).sort()
    expect(keys).toEqual([...ROW_KEYS_WITHOUT_COORDINATES].sort())
  })

  it('uses documentation coordinates only', () => {
    const row = fixture.withCoordinates!
    expect(row.lat).toBe(10.5)
    expect(row.lon).toBe(20.5)
  })

  it('uses a documentation address in every row', () => {
    for (const row of Object.values(fixture)) {
      expect(String(row!.ip)).toMatch(/^198\.51\.100\.\d{1,3}$/)
    }
  })

  it('carries no address field inside the map fixture', () => {
    const map = load(MAP_FIXTURE) as unknown as { points: Array<Record<string, unknown>> }
    for (const point of map.points) expect(Object.keys(point)).not.toContain('ip')
  })
})
