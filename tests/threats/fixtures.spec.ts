import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * The fixtures stand in for live Strix responses in every test. They must
 * stay inside the contract (top-level keys only) and must never carry a live
 * address: every address is from an RFC 5737 or RFC 3849 documentation range.
 */

const FIXTURE_DIR = join(repoRoot, 'tests/threats/fixtures')

const KEYS_BY_FILE: Record<string, string[]> = {
  'stats-24h.json': ['generatedAt',
'range',
'totals',
'series',
'topCountries',
'topClientBrands',
'topCommands',
'protocolVersions',
'payloadKinds'],
  'stats-7d.json': ['generatedAt',
'range',
'totals',
'series',
'topCountries',
'topClientBrands',
'topCommands',
'protocolVersions',
'payloadKinds'],
  'stats-simulation.json': ['generatedAt',
'range',
'totals',
'series',
'topCountries',
'topClientBrands',
'topCommands',
'protocolVersions',
'payloadKinds',
'simulation'],
  'stats-30d.json': ['generatedAt',
'range',
'totals',
'series',
'topCountries',
'topClientBrands',
'topCommands',
'protocolVersions',
'payloadKinds'],
  'bots-page.json': ['generatedAt',
'items',
'nextCursor'],
  'bot-detail.json': ['generatedAt',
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
'recentSessions'],
  'bot-detail-empty.json': ['generatedAt',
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
'recentSessions'],
  'bot-login-identity.json': ['generatedAt',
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
'recentSessions'],
  'activity.json': ['generatedAt', 'items'],
  'not-found.json': ['error'],
  'groups-asn.json': ['generatedAt',
'by',
'items'],
  'groups-country.json': ['generatedAt',
'by',
'items'],
  'groups-50.json': ['generatedAt',
'by',
'items'],
  'groups-unknown.json': ['generatedAt',
'by',
'items'],
  'groups-error.json': ['error'],
  'bots-asn.json': ['generatedAt',
'items',
'nextCursor'],
  'bots-country.json': ['generatedAt',
'items',
'nextCursor'],
  'bot-coordinates.json': ['withCoordinates',
'nullCoordinates',
'noCoordinateKeys'],
  'map-24h.json': ['generatedAt',
'range',
'points'],
  'map-24h-empty.json': ['generatedAt',
'range',
'points'],
}

const IPV4_DOCUMENTATION = [/^192\.0\.2\.\d{1,3}$/,
/^198\.51\.100\.\d{1,3}$/,
/^203\.0\.113\.\d{1,3}$/]
const IPV6_DOCUMENTATION = /^2001:db8:/i

function collectValues(node: unknown, key: string, found: unknown[] = []): unknown[] {
  if (Array.isArray(node)) {
    for (const item of node) collectValues(item, key, found)
  } else if (node !== null && typeof node === 'object') {
    for (const [name, value] of Object.entries(node)) {
      if (name === key) found.push(value)
      collectValues(value, key, found)
    }
  }
  return found
}

function load(name: string): unknown {
  return JSON.parse(readFileSync(join(FIXTURE_DIR, name), 'utf8'))
}

describe('threat fixtures', () => {
  it('ships every fixture the tests read', () => {
    expect(readdirSync(FIXTURE_DIR).sort()).toEqual(Object.keys(KEYS_BY_FILE).sort())
  })

  it.each(Object.keys(KEYS_BY_FILE))('%s has only the contract keys at the top level', (name) => {
    const body = load(name) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual([...KEYS_BY_FILE[name]!].sort())
  })

  it('uses only documentation addresses', () => {
    const addresses = [
      ...collectValues(load('bots-page.json'), 'ip'),
      ...collectValues(load('bot-detail.json'), 'ip'),
      ...collectValues(load('bot-detail-empty.json'), 'ip'),
      ...collectValues(load('bot-login-identity.json'), 'ip'),
      ...collectValues(load('activity.json'), 'ip'),
    ] as string[]
    expect(addresses.length).toBeGreaterThan(0)
    for (const address of addresses) {
      const documented = IPV4_DOCUMENTATION.some(pattern => pattern.test(address))
        || IPV6_DOCUMENTATION.test(address)
      expect(documented, `${address} is not a documentation address`).toBe(true)
    }
  })

  it('uses only autonomous system numbers reserved for documentation', () => {
    const numbers = [
      ...collectValues(load('bots-page.json'), 'asn'),
      ...collectValues(load('bot-detail.json'), 'asn'),
      ...collectValues(load('activity.json'), 'asn'),
    ].filter((value): value is number => typeof value === 'number')
    for (const asn of numbers) {
      expect(asn, `${asn} is outside the documentation range`).toBeGreaterThanOrEqual(64496)
      expect(asn).toBeLessThanOrEqual(64511)
    }
  })
})
