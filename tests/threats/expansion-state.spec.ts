import { describe, expect, it } from 'vitest'
import { createGroupExpansion } from '../../layers/threats/utils/expansionState'
import type { BotList, RequestOutcome } from '../../layers/threats/types'

const LIST: BotList = { generatedAt: '2026-12-05T12:00:00Z', items: [], nextCursor: null }

/** A fake fetch: each call is recorded and answers with the next queued outcome. */
function fakeFetch(...outcomes: RequestOutcome<BotList>[]) {
  const calls: number[] = []
  const load = async (): Promise<RequestOutcome<BotList>> => {
    calls.push(calls.length + 1)
    return outcomes.shift() ?? { kind: 'failure', reason: 'network' }
  }
  return { load, calls }
}

describe('group expansion', () => {
  it('starts collapsed and sends no request', () => {
    const { load, calls } = fakeFetch({ kind: 'success', value: LIST })
    const expansion = createGroupExpansion(load)
    expect(expansion.state()).toMatchObject({ open: false, status: 'idle' })
    expect(calls).toHaveLength(0)
  })

  it('sends one request on the first expansion', async () => {
    const { load, calls } = fakeFetch({ kind: 'success', value: LIST })
    const expansion = createGroupExpansion(load)
    await expansion.toggle()
    expect(expansion.state()).toMatchObject({ open: true, status: 'ready' })
    expect(calls).toHaveLength(1)
  })

  it('sends no request on collapse and expand again after the bots are loaded', async () => {
    const { load, calls } = fakeFetch({ kind: 'success', value: LIST })
    const expansion = createGroupExpansion(load)
    await expansion.toggle()
    await expansion.toggle()
    expect(expansion.state()).toMatchObject({ open: false, status: 'ready' })
    await expansion.toggle()
    expect(expansion.state()).toMatchObject({ open: true, status: 'ready' })
    expect(calls).toHaveLength(1)
  })

  it('shows the unavailable state after a failed request', async () => {
    const { load } = fakeFetch({ kind: 'failure', reason: 'http', status: 500 })
    const expansion = createGroupExpansion(load)
    await expansion.toggle()
    expect(expansion.state()).toMatchObject({ open: true, status: 'unavailable', canRetry: true })
  })

  it('sends one more request when the user retries after a failure', async () => {
    const { load, calls } = fakeFetch(
      { kind: 'failure', reason: 'timeout' },
      { kind: 'success', value: LIST },
    )
    const expansion = createGroupExpansion(load)
    await expansion.toggle()
    await expansion.retry()
    expect(calls).toHaveLength(2)
    expect(expansion.state()).toMatchObject({ open: true, status: 'ready' })
  })

  it('does not resend on a toggle after a failure; only retry does', async () => {
    const { load, calls } = fakeFetch({ kind: 'failure', reason: 'network' })
    const expansion = createGroupExpansion(load)
    await expansion.toggle()
    await expansion.toggle()
    await expansion.toggle()
    expect(calls).toHaveLength(1)
  })

  it('sends no request for an unknown group and says it cannot retry', async () => {
    const { calls } = fakeFetch({ kind: 'success', value: LIST })
    const expansion = createGroupExpansion(null)
    await expansion.toggle()
    await expansion.retry()
    expect(calls).toHaveLength(0)
    expect(expansion.state()).toMatchObject({ open: true, status: 'unavailable', canRetry: false })
  })
})
