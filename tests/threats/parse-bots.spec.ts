import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseActivityFeed, parseBotDetail, parseBotExpansion, parseBotList, parseBotSummary } from '../../layers/threats/utils/parseBots'
import { repoRoot } from '../helpers/sources'

// The fixtures are untyped JSON on purpose: the tests change single fields to break the contract.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Doc = Record<string, any>

function load(name: string): Doc {
  return JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures', name), 'utf8'))
}

describe('parseBotList, parseBotDetail and parseActivityFeed', () => {
  it('accepts the bot list fixture with its cursor', () => {
    expect(parseBotList(load('bots-page.json'))).not.toBeNull()
  })

  it.each(['bot-detail.json', 'bot-detail-empty.json'])('accepts %s', (name) => {
    expect(parseBotDetail(load(name))).not.toBeNull()
  })

  it('accepts the activity fixture', () => {
    expect(parseActivityFeed(load('activity.json'))).not.toBeNull()
  })

  it('accepts the traffic and rate-limit fields that Strix 1.4.0 sends on a bot row', () => {
    const body = load('bots-page.json')
    Object.assign(body.items[0], {
      bytesIn: 4096,
      bytesOut: 8192,
      rateLimited: true,
      rateLimitedSince: '2026-12-05T11:50:00Z',
      rateLimitedUntil: '2026-12-05T12:20:00Z',
      rateLimitOffenses: 2,
    })
    expect(parseBotList(body)).not.toBeNull()
  })

  it('accepts the traffic and rate-limit fields that Strix 1.4.0 sends on a bot detail with a session', () => {
    const body = load('bot-detail.json')
    Object.assign(body, {
      bytesIn: 4096,
      bytesOut: 8192,
      rateLimited: false,
      rateLimitedSince: null,
      rateLimitedUntil: null,
      rateLimitOffenses: 0,
    })
    Object.assign(body.recentSessions[0], { bytesIn: 1024, bytesOut: 2048 })
    expect(parseBotDetail(body)).not.toBeNull()
  })

  it('accepts the byte fields that Strix 1.4.0 sends on an activity item', () => {
    const body = load('activity.json')
    Object.assign(body.items[0], { bytesIn: 1024, bytesOut: 2048 })
    expect(parseActivityFeed(body)).not.toBeNull()
  })

  it('rejects a surprise key on a bot row even though the Strix 1.4.0 fields are accepted', () => {
    const body = load('bots-page.json')
    Object.assign(body.items[0], { rateLimited: true, surprise: 1 })
    expect(parseBotList(body)).toBeNull()
  })

  it('rejects a surprise key on an activity item', () => {
    const body = load('activity.json')
    body.items[0].surprise = 1
    expect(parseActivityFeed(body)).toBeNull()
  })

  it('rejects a bot with more than five usernames', () => {
    const body = load('bot-detail.json')
    body.usernames = ['a',
'b',
'c',
'd',
'e',
'f']
    expect(parseBotDetail(body)).toBeNull()
  })

  it('rejects a detail with more than twenty recent sessions', () => {
    const body = load('bot-detail.json')
    const session = body.recentSessions[0]
    body.recentSessions = Array.from({ length: 21 }, () => structuredClone(session))
    expect(parseBotDetail(body)).toBeNull()
  })

  it('rejects an event text that is not a string', () => {
    const body = load('bot-detail.json')
    body.recentSessions[0].events[1].text = 5
    expect(parseBotDetail(body)).toBeNull()
  })

  it('rejects a bot address that is not an IP address', () => {
    const body = load('bots-page.json')
    body.items[0].ip = 'not-an-ip'
    expect(parseBotList(body)).toBeNull()
  })

  it('rejects a bot address with a port or a path attached', () => {
    const body = load('bot-detail.json')
    body.ip = '203.0.113.7/v1'
    expect(parseBotDetail(body)).toBeNull()
  })

  it('rejects an unknown key on a bot row', () => {
    const body = load('bots-page.json')
    body.items[0].password = 'hunter2'
    expect(parseBotList(body)).toBeNull()
  })

  it('rejects an unknown key on an activity item', () => {
    const body = load('activity.json')
    body.items[0].raw = 'x'
    expect(parseActivityFeed(body)).toBeNull()
  })

  it('rejects a stage the contract does not name', () => {
    const body = load('bots-page.json')
    body.items[0].maxStage = 'exploit'
    expect(parseBotList(body)).toBeNull()
  })

  it('rejects an event kind the contract does not name', () => {
    const body = load('bot-detail.json')
    body.recentSessions[0].events[0].event = 'ping'
    expect(parseBotDetail(body)).toBeNull()
  })

  it('rejects a list whose items are not an array', () => {
    expect(parseBotList({ generatedAt: 'x', items: null, nextCursor: null })).toBeNull()
  })
})

describe('parseBotExpansion', () => {
  it.each(['bots-asn.json', 'bots-country.json'])('accepts %s as an expansion', (name) => {
    expect(parseBotExpansion(load(name))).not.toBeNull()
  })

  it('accepts exactly twenty bots in an expansion', () => {
    const body = load('bots-asn.json')
    const bot = body.items[0]
    body.items = Array.from({ length: 20 }, () => structuredClone(bot))
    expect(parseBotExpansion(body)).not.toBeNull()
  })

  it('rejects more than twenty bots in an expansion', () => {
    const body = load('bots-asn.json')
    const bot = body.items[0]
    body.items = Array.from({ length: 21 }, () => structuredClone(bot))
    expect(parseBotExpansion(body)).toBeNull()
  })

  it('rejects an asn that is a string rather than a number or null', () => {
    const body = load('bots-asn.json')
    body.items[0].asn = '64496'
    expect(parseBotExpansion(body)).toBeNull()
    expect(parseBotList(body)).toBeNull()
  })
})

describe('parseBotSummary', () => {
  it('accepts one bot row of the list contract', () => {
    const row = load('bots-asn.json').items[0]
    expect(parseBotSummary(row)).toEqual(row)
  })

  it('rejects a row with an extra key, as a stream event must not carry more than a row', () => {
    const row = { ...load('bots-asn.json').items[0], generatedAt: '2026-12-05T12:00:00Z' }
    expect(parseBotSummary(row)).toBeNull()
  })

  it('rejects an address that is not an IP address', () => {
    const row = { ...load('bots-asn.json').items[0], ip: 'not-an-address' }
    expect(parseBotSummary(row)).toBeNull()
  })

  it('rejects a list where one bot is expected', () => {
    expect(parseBotSummary(load('bots-asn.json'))).toBeNull()
  })
})

describe('session client identity', () => {
  const withSession = (mutate: (session: Doc) => void): Doc => {
    const body = load('bot-login-identity.json')
    mutate(body.recentSessions[0])
    return body
  }

  it('accepts the identity fixture with an empty, a null and a name as username', () => {
    expect(parseBotDetail(load('bot-login-identity.json'))).not.toBeNull()
  })

  it('keeps the username, the client UUID and its kind of each session', () => {
    const bot = parseBotDetail(load('bot-login-identity.json'))
    expect(bot?.recentSessions.map(session => [session.username,
session.clientUuid,
session.clientUuidKind]))
      .toEqual([[null,
null,
null],
['',
'9f8e7d6c',
'other'],
['steve',
'1a2b3c4d',
'offline']])
  })

  it('accepts a session that does not carry the identity fields yet', () => {
    expect(parseBotDetail(load('bot-detail.json'))).not.toBeNull()
  })

  it('reads a missing identity field as null', () => {
    const bot = parseBotDetail(load('bot-detail.json'))
    expect(bot?.recentSessions[0]?.clientUuid).toBeNull()
    expect(bot?.recentSessions[0]?.clientUuidKind).toBeNull()
  })

  it('rejects a client UUID of seven characters', () => {
    expect(parseBotDetail(withSession(s => { s.clientUuid = '1a2b3c4' }))).toBeNull()
  })

  it('rejects a client UUID of nine characters', () => {
    expect(parseBotDetail(withSession(s => { s.clientUuid = '1a2b3c4d5' }))).toBeNull()
  })

  it('rejects a client UUID with a character that is not hexadecimal', () => {
    expect(parseBotDetail(withSession(s => { s.clientUuid = '1a2b3c4z' }))).toBeNull()
  })

  it('rejects a client UUID kind the contract does not name', () => {
    expect(parseBotDetail(withSession(s => { s.clientUuidKind = 'mojang' }))).toBeNull()
  })

  it('rejects a username that is neither a string nor null', () => {
    expect(parseBotDetail(withSession(s => { s.username = 5 }))).toBeNull()
  })

  it('rejects an unknown key on a session next to the identity fields', () => {
    expect(parseBotDetail(withSession(s => { s.password = 'hunter2' }))).toBeNull()
  })

  it('rejects an invalid client UUID on an activity item', () => {
    const body = load('activity.json')
    body.items[0].clientUuid = 'not-a-uuid'
    expect(parseActivityFeed(body)).toBeNull()
  })
})

