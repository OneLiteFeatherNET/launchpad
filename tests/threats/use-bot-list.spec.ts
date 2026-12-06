import { describe, expect, it } from 'vitest'
import { createBotListController, type BotListQuery } from '../../layers/threats/utils/botListController'
import type { BotList, BotSummary, RequestOutcome } from '../../layers/threats/types'

const row = (ip: string): BotSummary => ({
  ip,
  asn: null,
  asOrg: null,
  country: null,
  firstSeen: '2026-12-05T11:00:00Z',
  lastSeen: '2026-12-05T11:00:00Z',
  sessions: 1,
  maxStage: 'ping',
  lastBrand: null,
  usernames: [],
})

const page = (ips: string[], nextCursor: string | null): BotList => ({
  generatedAt: '2026-12-05T12:00:00Z',
  items: ips.map(row),
  nextCursor,
})

const QUERY: BotListQuery = { sort: 'last_seen', stage: '', country: '', q: '' }

/** A fake page source: each call returns the next scripted outcome and records its arguments. */
function scripted(outcomes: Array<RequestOutcome<BotList>>) {
  const calls: Array<{ query: BotListQuery; cursor: string | null }> = []
  const load = async (query: BotListQuery, cursor: string | null) => {
    calls.push({ query: { ...query }, cursor })
    return outcomes.shift() ?? { kind: 'failure', reason: 'network' }
  }
  return { load, calls }
}

describe('createBotListController', () => {
  it('shows the first page after a reset', async () => {
    const source = scripted([{ kind: 'success', value: page(['203.0.113.1', '203.0.113.2'], 'c1') }])
    const list = createBotListController(source.load)
    await list.reset(QUERY)
    expect(list.state().rows.map(r => r.ip)).toEqual(['203.0.113.1', '203.0.113.2'])
  })

  it('appends the next page on load more', async () => {
    const source = scripted([
      { kind: 'success', value: page(['203.0.113.1'], 'c1') }, { kind: 'success', value: page(['203.0.113.2'], null) },
    ])
    const list = createBotListController(source.load)
    await list.reset(QUERY)
    await list.loadMore()
    expect(list.state().rows.map(r => r.ip)).toEqual(['203.0.113.1', '203.0.113.2'])
    expect(source.calls[1]!.cursor).toBe('c1')
  })

  it('replaces the rows when the filter or the sort changes', async () => {
    const source = scripted([
      { kind: 'success', value: page(['203.0.113.1'], 'c1') }, { kind: 'success', value: page(['198.51.100.9'], null) },
    ])
    const list = createBotListController(source.load)
    await list.reset(QUERY)
    await list.reset({ ...QUERY, sort: 'sessions', stage: 'payload' })
    expect(list.state().rows.map(r => r.ip)).toEqual(['198.51.100.9'])
    expect(source.calls[1]!.cursor).toBeNull()
  })

  it('hides load more when the API returned no cursor', async () => {
    const source = scripted([{ kind: 'success', value: page(['203.0.113.1'], null) }])
    const list = createBotListController(source.load)
    await list.reset(QUERY)
    expect(list.state().cursor).toBeNull()
  })

  it('is empty, not unavailable, for a valid answer without rows', async () => {
    const source = scripted([{ kind: 'success', value: page([], null) }])
    const list = createBotListController(source.load)
    await list.reset(QUERY)
    expect(list.state().status).toBe('empty')
  })

  it('is unavailable after a failure and keeps no stale rows', async () => {
    const source = scripted([{ kind: 'failure', reason: 'http', status: 503 }])
    const list = createBotListController(source.load)
    await list.reset(QUERY)
    expect(list.state()).toMatchObject({ status: 'unavailable', rows: [] })
  })

  it('ignores an answer that arrives after a newer filter was chosen', async () => {
    let finishFirst: (value: RequestOutcome<BotList>) => void = () => {}
    const load = (query: BotListQuery) => {
      if (query.sort === 'last_seen') {
        return new Promise<RequestOutcome<BotList>>((resolve) => { finishFirst = resolve })
      }
      return Promise.resolve<RequestOutcome<BotList>>({ kind: 'success', value: page(['198.51.100.9'], null) })
    }
    const list = createBotListController(load)
    const slow = list.reset(QUERY)
    await list.reset({ ...QUERY, sort: 'sessions' })
    finishFirst({ kind: 'success', value: page(['203.0.113.1'], null) })
    await slow
    expect(list.state().rows.map(r => r.ip)).toEqual(['198.51.100.9'])
  })

  it('applies a patch to the rows shown, without a request', async () => {
    const source = scripted([{ kind: 'success', value: page(['203.0.113.1'], null) }])
    const list = createBotListController(source.load)
    await list.reset(QUERY)
    list.patch(rows => [row('198.51.100.9'), ...rows])
    expect(list.state().rows.map(r => r.ip)).toEqual(['198.51.100.9', '203.0.113.1'])
    expect(source.calls).toHaveLength(1)
  })

  it('ignores a patch while the list is loading', () => {
    const source = scripted([])
    const list = createBotListController(source.load)
    list.patch(rows => [row('198.51.100.9'), ...rows])
    expect(list.state().rows).toEqual([])
  })
})
