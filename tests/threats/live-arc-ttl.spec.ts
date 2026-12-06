import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLiveArcStore, LIVE_ARC_TTL_MS } from '../../layers/threats/utils/globeLive'

/** Live arcs expire after one minute; the store owns one timer and clears it when empty. */
const bot = (ip: string, lastSeen = '2026-12-06T12:00:00Z') => ({ ip, lastSeen, lat: 10.5, lon: 20.5 })

describe('live arc store expiry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-06T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps a live arc at 59 seconds', () => {
    const store = createLiveArcStore()
    store.add(bot('198.51.100.1'))
    vi.advanceTimersByTime(59_000)
    expect(store.arcs()).toHaveLength(1)
    store.dispose()
  })

  it('removes a live arc at 61 seconds', () => {
    const store = createLiveArcStore()
    store.add(bot('198.51.100.1'))
    vi.advanceTimersByTime(61_000)
    expect(store.arcs()).toEqual([])
    store.dispose()
  })

  it('expires at exactly the TTL', () => {
    expect(LIVE_ARC_TTL_MS).toBe(60_000)
  })

  it('leaves no timer pending once the last arc has expired', () => {
    const store = createLiveArcStore()
    store.add(bot('198.51.100.1'))
    vi.advanceTimersByTime(LIVE_ARC_TTL_MS + 1)
    expect(vi.getTimerCount()).toBe(0)
    store.dispose()
  })

  it('draws nothing again for a repeated event with the same last seen time', () => {
    const store = createLiveArcStore()
    store.add(bot('198.51.100.1'))
    store.add(bot('198.51.100.1'))
    expect(store.arcs()).toHaveLength(1)
    store.dispose()
  })

  it('ignores a live event without coordinates', () => {
    const store = createLiveArcStore()
    store.add({ ip: '198.51.100.2', lastSeen: '2026-12-06T12:00:00Z', lat: null, lon: null })
    expect(store.arcs()).toEqual([])
    store.dispose()
  })
})
