import { describe, expect, it } from 'vitest'
import { mergeFirstPage, mergeStreamBot } from '../../layers/threats/utils/streamMerge'
import type { BotSummary } from '../../layers/threats/types'

const bot = (ip: string, overrides: Partial<BotSummary> = {}): BotSummary => ({
  ip,
  asn: 64500,
  asOrg: 'Example Hosting',
  country: 'DE',
  firstSeen: '2026-12-05T11:00:00Z',
  lastSeen: '2026-12-05T11:00:00Z',
  sessions: 1,
  maxStage: 'ping',
  lastBrand: null,
  usernames: [],
  ...overrides,
})

const everything = () => true
const nothing = () => false
const addresses = (rows: BotSummary[]) => rows.map(row => row.ip)

describe('mergeStreamBot', () => {
  it('replaces the row of an address that is already shown, in place', () => {
    const rows = [bot('203.0.113.1'), bot('203.0.113.2')]
    const updated = bot('203.0.113.2', { sessions: 7, maxStage: 'payload' })
    const merged = mergeStreamBot(rows, updated, everything, 10)
    expect(addresses(merged)).toEqual(['203.0.113.1', '203.0.113.2'])
    expect(merged[1]).toEqual(updated)
  })

  it('inserts a new address matching the filters at the top', () => {
    const rows = [bot('203.0.113.1')]
    const merged = mergeStreamBot(rows, bot('198.51.100.9'), everything, 10)
    expect(addresses(merged)).toEqual(['198.51.100.9', '203.0.113.1'])
  })

  it('ignores a new address that does not match the filters', () => {
    const rows = [bot('203.0.113.1')]
    const merged = mergeStreamBot(rows, bot('198.51.100.9'), nothing, 10)
    expect(addresses(merged)).toEqual(['203.0.113.1'])
  })

  it('never returns more rows than the size, dropping the oldest at the bottom', () => {
    const rows = [bot('203.0.113.1'),
bot('203.0.113.2'),
bot('203.0.113.3')]
    const merged = mergeStreamBot(rows, bot('198.51.100.9'), everything, 3)
    expect(addresses(merged)).toEqual(['198.51.100.9',
'203.0.113.1',
'203.0.113.2'])
  })

  it('does not change the input list', () => {
    const rows = [bot('203.0.113.1'), bot('203.0.113.2')]
    const snapshot = [...rows]
    mergeStreamBot(rows, bot('198.51.100.9'), everything, 2)
    mergeStreamBot(rows, bot('203.0.113.2', { sessions: 4 }), everything, 2)
    expect(rows).toEqual(snapshot)
  })

  it('asks the given predicate about a new address and nothing else', () => {
    const rows = [bot('203.0.113.1')]
    const asked: string[] = []
    const predicate = (candidate: BotSummary) => {
      asked.push(candidate.ip)
      return candidate.country === 'FR'
    }
    mergeStreamBot(rows, bot('198.51.100.9', { country: 'FR' }), predicate, 10)
    mergeStreamBot(rows, bot('198.51.100.8', { country: 'DE' }), predicate, 10)
    mergeStreamBot(rows, bot('203.0.113.1', { country: 'DE' }), predicate, 10)
    expect(asked).toEqual(['198.51.100.9', '198.51.100.8'])
  })
})

describe('mergeFirstPage', () => {
  it('puts the rows of a fresh first page on top and keeps the rows below them', () => {
    const rows = [bot('203.0.113.1'),
bot('203.0.113.2'),
bot('203.0.113.3')]
    const page = [bot('198.51.100.9'), bot('203.0.113.2', { sessions: 5 })]
    const merged = mergeFirstPage(rows, page, 10)
    expect(addresses(merged)).toEqual(['198.51.100.9',
'203.0.113.2',
'203.0.113.1',
'203.0.113.3'])
    expect(merged[1]!.sessions).toBe(5)
  })

  it('never returns more rows than the size', () => {
    const rows = [bot('203.0.113.1'), bot('203.0.113.2')]
    const merged = mergeFirstPage(rows, [bot('198.51.100.9')], 2)
    expect(merged).toHaveLength(2)
    expect(addresses(merged)).toEqual(['198.51.100.9', '203.0.113.1'])
  })
})
