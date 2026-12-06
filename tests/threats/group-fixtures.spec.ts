import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

// The fixtures stand in for live group responses. They carry documentation
// addresses, documentation AS numbers and invented network names only.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Doc = Record<string, any>

const FIXTURE_DIR = join(repoRoot, 'tests/threats/fixtures')

const GROUP_FILES = ['groups-asn.json',
'groups-country.json',
'groups-50.json',
'groups-unknown.json']
const GROUP_ITEM_KEYS = ['key',
'asn',
'asOrg',
'country',
'protocolVersion',
'bots',
'sessions',
'firstSeen',
'lastSeen',
'maxStage'].sort()
const DOCUMENTATION_IPV4 = [/^192\.0\.2\.\d{1,3}$/,
/^198\.51\.100\.\d{1,3}$/,
/^203\.0\.113\.\d{1,3}$/]
const DOCUMENTATION_IPV6 = /^2001:db8:/i

function load(name: string): Doc {
  return JSON.parse(readFileSync(join(FIXTURE_DIR, name), 'utf8'))
}

describe('group fixtures', () => {
  it.each(GROUP_FILES)('%s has only the group contract keys at the top level and per item', (name) => {
    const body = load(name)
    expect(Object.keys(body).sort()).toEqual(['by',
'generatedAt',
'items'].sort())
    for (const item of body.items as Doc[]) {
      expect(Object.keys(item).sort(), `item ${item.key}`).toEqual(GROUP_ITEM_KEYS)
    }
  })

  it.each(GROUP_FILES)('%s names only documentation AS numbers and invented organisations', (name) => {
    for (const item of load(name).items as Doc[]) {
      if (item.asn !== null) {
        expect(item.asn, `asn ${item.asn}`).toBeGreaterThanOrEqual(64496)
        expect(item.asn).toBeLessThanOrEqual(64511)
      }
      if (item.asOrg !== null) {
        expect(item.asOrg, `asOrg ${item.asOrg}`).toMatch(/^Example Network \d+$/)
      }
    }
  })

  it('keeps the fifty-group fixture at exactly fifty items', () => {
    expect(load('groups-50.json').items).toHaveLength(50)
  })

  it('gives the unknown group no AS number and no organisation in an AS document', () => {
    const body = load('groups-unknown.json')
    expect(body.by).toBe('asn')
    expect(body.items).toEqual([expect.objectContaining({ key: 'unknown', asn: null, asOrg: null })])
  })

  it('gives every country group a two-letter code as both key and country', () => {
    for (const item of load('groups-country.json').items as Doc[]) {
      expect(item.country).toBe(item.key)
      expect(item.key).toMatch(/^[A-Z]{2}$/)
    }
  })

  it('keeps the error body to its single error key', () => {
    expect(Object.keys(load('groups-error.json'))).toEqual(['error'])
  })

  it.each(['bots-asn.json', 'bots-country.json'])('%s uses only documentation addresses and AS numbers', (name) => {
    const bots = load(name).items as Doc[]
    expect(bots.length).toBeGreaterThan(0)
    expect(bots.length).toBeLessThanOrEqual(20)
    for (const bot of bots) {
      const documented = DOCUMENTATION_IPV4.some(pattern => pattern.test(bot.ip))
        || DOCUMENTATION_IPV6.test(bot.ip)
      expect(documented, `${bot.ip} is not a documentation address`).toBe(true)
      if (bot.asn !== null) {
        expect(bot.asn).toBeGreaterThanOrEqual(64496)
        expect(bot.asn).toBeLessThanOrEqual(64511)
      }
    }
  })

  it('gives bots-asn.json only AS numbers, so every bot has an asn', () => {
    for (const bot of load('bots-asn.json').items as Doc[]) {
      expect(typeof bot.asn).toBe('number')
    }
  })
})
