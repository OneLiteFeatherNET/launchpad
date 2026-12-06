import { describe, expect, it } from 'vitest'
import type { BotListQuery } from '../../layers/threats/utils/botListController'
import { botMatchesFilters } from '../../layers/threats/utils/botFilterMatch'
import type { BotSummary } from '../../layers/threats/types'

const NO_FILTER: BotListQuery = { sort: 'last_seen', stage: '', country: '', q: '' }

const bot = (overrides: Partial<BotSummary> = {}): BotSummary => ({
  ip: '203.0.113.7',
  asn: 64500,
  asOrg: 'Example Hosting',
  country: 'DE',
  firstSeen: '2026-12-05T11:00:00Z',
  lastSeen: '2026-12-05T11:00:00Z',
  sessions: 1,
  maxStage: 'payload',
  lastBrand: 'vanilla',
  usernames: ['alex'],
  ...overrides,
})

describe('botMatchesFilters', () => {
  it('accepts every row when no filter is set', () => {
    expect(botMatchesFilters(NO_FILTER, bot())).toBe(true)
  })

  it('rejects a row whose furthest stage is not the stage filter', () => {
    expect(botMatchesFilters({ ...NO_FILTER, stage: 'payload' }, bot({ maxStage: 'ping' }))).toBe(false)
    expect(botMatchesFilters({ ...NO_FILTER, stage: 'payload' }, bot({ maxStage: 'payload' }))).toBe(true)
  })

  it('compares the country code without regard to case', () => {
    expect(botMatchesFilters({ ...NO_FILTER, country: 'de' }, bot({ country: 'DE' }))).toBe(true)
    expect(botMatchesFilters({ ...NO_FILTER, country: 'FR' }, bot({ country: 'DE' }))).toBe(false)
  })

  it('rejects a row when a filter the summary cannot answer is set', () => {
    expect(botMatchesFilters({ ...NO_FILTER, protocol: '764' }, bot())).toBe(false)
    expect(botMatchesFilters({ ...NO_FILTER, server: 'mc.example.net' }, bot())).toBe(false)
  })

  it('matches the search text against the address, the organisation, the brand and the usernames', () => {
    expect(botMatchesFilters({ ...NO_FILTER, q: 'example' }, bot())).toBe(true)
    expect(botMatchesFilters({ ...NO_FILTER, q: 'ALEX' }, bot())).toBe(true)
    expect(botMatchesFilters({ ...NO_FILTER, q: '203.0.113' }, bot())).toBe(true)
    expect(botMatchesFilters({ ...NO_FILTER, q: 'nothing' }, bot())).toBe(false)
  })
})
