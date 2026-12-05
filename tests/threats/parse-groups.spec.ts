import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseGroups } from '../../layers/threats/utils/parseGroups'
import { repoRoot } from '../helpers/sources'

// The fixtures are untyped JSON on purpose: the tests change single fields to break the contract.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Doc = Record<string, any>

function load(name: string): Doc {
  return JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures', name), 'utf8'))
}

describe('parseGroups', () => {
  it.each(['groups-asn.json', 'groups-country.json', 'groups-50.json', 'groups-unknown.json'])('accepts %s', (name) => {
    expect(parseGroups(load(name))).not.toBeNull()
  })

  it('accepts a protocol grouping whose key is the version number or -1', () => {
    const body = load('groups-asn.json')
    body.by = 'protocol'
    body.items = [
      { ...body.items[0], key: '774', asn: null, asOrg: null, protocolVersion: 774 },
      { ...body.items[1], key: '-1', asn: null, asOrg: null, protocolVersion: -1 },
    ]
    expect(parseGroups(body, 'protocol')).not.toBeNull()
  })

  it('rejects a document without its generatedAt key', () => {
    const body = load('groups-asn.json')
    delete body.generatedAt
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects a grouping the contract does not name', () => {
    const body = load('groups-asn.json')
    body.by = 'ip'
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects a document whose by differs from the grouping that was requested', () => {
    expect(parseGroups(load('groups-asn.json'), 'country')).toBeNull()
  })

  it('rejects an AS group whose key is a country code', () => {
    const body = load('groups-asn.json')
    body.items[0].key = 'DE'
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects a country group whose key is digits', () => {
    const body = load('groups-country.json')
    body.items[0].key = '64496'
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects an unknown group that still names an AS number', () => {
    const body = load('groups-unknown.json')
    body.items[0].asn = 64496
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects a bot count that is negative', () => {
    const body = load('groups-asn.json')
    body.items[0].bots = -1
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects a session count that is not an integer', () => {
    const body = load('groups-asn.json')
    body.items[0].sessions = 1.5
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects a group whose lastSeen is before its firstSeen', () => {
    const body = load('groups-asn.json')
    body.items[0].lastSeen = '2026-12-05T09:00:00Z'
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects more than fifty groups', () => {
    const body = load('groups-50.json')
    body.items.push({ ...body.items[0], key: 'AD' })
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects an unknown key on a group', () => {
    const body = load('groups-asn.json')
    body.items[0].password = 'hunter2'
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects an unknown key on the document', () => {
    const body = load('groups-asn.json')
    body.raw = 'x'
    expect(parseGroups(body)).toBeNull()
  })

  it('rejects the error body', () => {
    expect(parseGroups(load('groups-error.json'))).toBeNull()
  })
})
