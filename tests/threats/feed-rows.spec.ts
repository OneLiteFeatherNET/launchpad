import { describe, expect, it } from 'vitest'
import { feedRows } from '../../layers/threats/utils/feedRows'
import type { BotList, BotSummary } from '../../layers/threats/types'

const bot = (ip: string): BotSummary => ({
  ip,
  asn: 64500,
  asOrg: 'Example Hosting',
  country: 'DE',
  firstSeen: '2026-12-05T10:00:00Z',
  lastSeen: '2026-12-05T11:00:00Z',
  sessions: 2,
  maxStage: 'login',
  lastBrand: 'vanilla',
  usernames: ['alex'],
})

const list = (items: BotSummary[], nextCursor: string | null = 'cursor-2'): BotList => ({
  generatedAt: '2026-12-05T12:00:00Z',
  items,
  nextCursor,
})

const addresses = (count: number) => Array.from({ length: count }, (_, index) => `203.0.113.${index + 1}`)

describe('feedRows', () => {
  it('maps one row per bot in the response order', () => {
    const rows = feedRows(list([bot('203.0.113.1'), bot('203.0.113.2')]))
    expect(rows.map(row => row.ip)).toEqual(['203.0.113.1', '203.0.113.2'])
  })

  it('keeps the row fields of the bot', () => {
    const [row] = feedRows(list([bot('203.0.113.1')]))
    expect(row).toEqual(bot('203.0.113.1'))
  })

  it('shows at most ten rows', () => {
    const rows = feedRows(list(addresses(20).map(bot)))
    expect(rows).toHaveLength(10)
    expect(rows.at(-1)?.ip).toBe('203.0.113.10')
  })

  it('does not paginate: a next cursor adds no rows and asks for no more', () => {
    const rows = feedRows(list([bot('203.0.113.1')], 'cursor-2'))
    expect(rows).toHaveLength(1)
  })

  it('shows a duplicated address once, at its first position', () => {
    const rows = feedRows(list([bot('203.0.113.1'),
bot('203.0.113.2'),
bot('203.0.113.1')]))
    expect(rows.map(row => row.ip)).toEqual(['203.0.113.1', '203.0.113.2'])
  })

  it('counts only distinct addresses towards the limit of ten', () => {
    const items = [...addresses(5).map(bot),
...addresses(5).map(bot),
bot('203.0.113.9')]
    expect(feedRows(list(items)).map(row => row.ip)).toEqual([...addresses(5), '203.0.113.9'])
  })

  it('returns no rows for an empty response', () => {
    expect(feedRows(list([]))).toEqual([])
  })
})
