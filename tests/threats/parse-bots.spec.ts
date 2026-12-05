import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseActivityFeed, parseBotDetail, parseBotList } from '../../layers/threats/utils/parseBots'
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
