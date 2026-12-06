import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseActivityFeed, parseBotDetail, parseBotSummary } from '../../layers/threats/utils/parseBots'
import { repoRoot } from '../helpers/sources'

/**
 * The optional `lat` and `lon` keys of a bot row, a bot detail and an activity
 * item: accepted when absent, null or a pair of numbers; rejected otherwise.
 */
const fixture = JSON.parse(
  readFileSync(join(repoRoot, 'tests/threats/fixtures/bot-coordinates.json'), 'utf8'),
) as Record<string, Record<string, unknown>>

const withCoordinates = fixture.withCoordinates!
const nullCoordinates = fixture.nullCoordinates!
const noCoordinateKeys = fixture.noCoordinateKeys!

const detail = (row: Record<string, unknown>) => ({
  ...row,
  generatedAt: '2026-12-06T12:00:00Z',
  recentSessions: [],
})

const item = (overrides: Record<string, unknown>) => ({
  sessionId: '00000000-0000-4000-8000-000000000009',
  startedAt: '2026-12-06T11:57:00Z',
  endedAt: null,
  durationMs: null,
  protocolVersion: '774',
  intent: 'login',
  serverAddress: 'play.example.net',
  username: 'alex',
  brand: 'vanilla',
  stage: 'login',
  ip: '198.51.100.23',
  country: 'DE',
  asn: 64500,
  asOrg: 'Example Hosting',
  ...overrides,
})

const feed = (items: unknown[]) => ({ generatedAt: '2026-12-06T12:00:00Z', items })

describe('bot row coordinates', () => {
  it('accepts numeric coordinates', () => {
    expect(parseBotSummary(withCoordinates)).toMatchObject({ lat: 10.5, lon: 20.5 })
  })

  it('accepts null coordinates', () => {
    expect(parseBotSummary(nullCoordinates)).toMatchObject({ lat: null, lon: null })
  })

  it('accepts absent coordinates and gives no location', () => {
    expect(parseBotSummary(noCoordinateKeys)).not.toBeNull()
    expect(parseBotSummary(noCoordinateKeys)).not.toHaveProperty('lat')
  })

  it('rejects a numeric latitude with a null longitude', () => {
    expect(parseBotSummary({ ...withCoordinates, lon: null })).toBeNull()
  })

  it('rejects a latitude above 90', () => {
    expect(parseBotSummary({ ...withCoordinates, lat: 91 })).toBeNull()
  })

  it('rejects a latitude below -90', () => {
    expect(parseBotSummary({ ...withCoordinates, lat: -90.5 })).toBeNull()
  })

  it('rejects a longitude above 180', () => {
    expect(parseBotSummary({ ...withCoordinates, lon: 180.5 })).toBeNull()
  })

  it('rejects a longitude below -180', () => {
    expect(parseBotSummary({ ...withCoordinates, lon: -181 })).toBeNull()
  })

  it('rejects a non-finite coordinate', () => {
    expect(parseBotSummary({ ...withCoordinates, lat: Number.NaN })).toBeNull()
  })

  it('rejects an infinite coordinate', () => {
    expect(parseBotSummary({ ...withCoordinates, lon: Number.POSITIVE_INFINITY })).toBeNull()
  })

  it('rejects a coordinate given as text', () => {
    expect(parseBotSummary({ ...withCoordinates, lat: '10.5' })).toBeNull()
  })

  it('rejects an unknown key next to the coordinates', () => {
    expect(parseBotSummary({ ...withCoordinates, ip2: '198.51.100.1' })).toBeNull()
  })
})

describe('bot detail coordinates', () => {
  it('accepts numeric coordinates', () => {
    expect(parseBotDetail(detail(withCoordinates))).toMatchObject({ lat: 10.5, lon: 20.5 })
  })

  it('accepts null coordinates', () => {
    expect(parseBotDetail(detail(nullCoordinates))).not.toBeNull()
  })

  it('accepts absent coordinates', () => {
    expect(parseBotDetail(detail(noCoordinateKeys))).not.toBeNull()
  })

  it('rejects one coordinate only', () => {
    const { lon: _lon, ...latOnly } = withCoordinates
    expect(parseBotDetail(detail({ ...latOnly, lat: 10.5 }))).toBeNull()
  })

  it('still rejects an unknown key', () => {
    expect(parseBotDetail({ ...detail(withCoordinates), extra: true })).toBeNull()
  })
})

describe('activity item coordinates', () => {
  it('accepts an item with numeric coordinates', () => {
    const parsed = parseActivityFeed(feed([item({ lat: 10.5, lon: 20.5 })]))
    expect(parsed?.items[0]).toMatchObject({ lat: 10.5, lon: 20.5 })
  })

  it('accepts an item with null coordinates', () => {
    expect(parseActivityFeed(feed([item({ lat: null, lon: null })]))).not.toBeNull()
  })

  it('accepts an item without coordinate keys', () => {
    expect(parseActivityFeed(feed([item({})]))).not.toBeNull()
  })

  it('rejects an item with both coordinates out of range', () => {
    expect(parseActivityFeed(feed([item({ lat: 95, lon: 20 })]))).toBeNull()
  })

  it('still rejects an unknown key on an item', () => {
    expect(parseActivityFeed(feed([item({ address: '198.51.100.1' })]))).toBeNull()
  })
})
