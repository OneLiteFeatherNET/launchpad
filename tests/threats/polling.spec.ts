import { describe, expect, it } from 'vitest'
import { createPolling, type PollingTimers, type PollingVisibility } from '../../layers/threats/utils/polling'

const MINUTE = 60_000

/** Timers that only move when a test says so: no wall-clock wait anywhere. */
function manualTimers() {
  let nextHandle = 1
  let elapsed = 0
  const timers = new Map<number, { due: number; every: number; run: () => void }>()
  const api: PollingTimers = {
    set(callback, ms) {
      const handle = nextHandle++
      timers.set(handle, { due: elapsed + ms, every: ms, run: callback })
      return handle
    },
    clear(handle) {
      timers.delete(handle as number)
    },
  }
  return {
    api,
    advance(ms: number) {
      const end = elapsed + ms
      while (true) {
        const next = [...timers.entries()].sort((a, b) => a[1].due - b[1].due)[0]
        if (!next || next[1].due > end) break
        elapsed = next[1].due
        next[1].due += next[1].every
        next[1].run()
      }
      elapsed = end
    },
    count: () => timers.size,
  }
}

function visibility(initial: boolean) {
  let visible = initial
  const listeners = new Set<() => void>()
  const api: PollingVisibility = {
    isVisible: () => visible,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
  return {
    api,
    set(next: boolean) {
      visible = next
      for (const listener of [...listeners]) listener()
    },
    listeners: () => listeners.size,
  }
}

/** Lets resolved promises run their continuations, without any timer. */
async function settle() {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
}

function clock(start: number) {
  let current = start
  return { api: { now: () => current }, set: (value: number) => { current = value } }
}

describe('createPolling', () => {
  it('requests once per interval while the page is visible', async () => {
    const timers = manualTimers()
    const seen = visibility(true)
    let requests = 0
    const polling = createPolling({
      run: async () => { requests += 1 },
      intervalMs: MINUTE,
      timers: timers.api,
      visibility: seen.api,
      clock: clock(0).api,
    })
    polling.start()
    timers.advance(MINUTE)
    await settle()
    timers.advance(MINUTE)
    await settle()
    expect(requests).toBe(2)
    polling.stop()
  })

  it('sends no request while the page is hidden', async () => {
    const timers = manualTimers()
    let requests = 0
    const polling = createPolling({
      run: async () => { requests += 1 },
      intervalMs: MINUTE,
      timers: timers.api,
      visibility: visibility(false).api,
      clock: clock(0).api,
    })
    polling.start()
    timers.advance(5 * MINUTE)
    await settle()
    expect(requests).toBe(0)
    polling.stop()
  })

  it('requests once immediately when the page becomes visible again', async () => {
    const timers = manualTimers()
    const seen = visibility(false)
    let requests = 0
    const polling = createPolling({
      run: async () => { requests += 1 },
      intervalMs: MINUTE,
      timers: timers.api,
      visibility: seen.api,
      clock: clock(0).api,
    })
    polling.start()
    timers.advance(2 * MINUTE)
    seen.set(true)
    await settle()
    expect(requests).toBe(1)
    polling.stop()
  })

  it('does not start a second request while one is still in flight', async () => {
    const timers = manualTimers()
    let requests = 0
    let release: () => void = () => {}
    const polling = createPolling({
      run: () => {
        requests += 1
        return new Promise<void>((resolve) => { release = resolve })
      },
      intervalMs: MINUTE,
      timers: timers.api,
      visibility: visibility(true).api,
      clock: clock(0).api,
    })
    polling.start()
    timers.advance(MINUTE)
    expect(requests).toBe(1)
    release()
    await settle()
    polling.stop()
  })

  it('keeps polling after a failed request and records the time of the last success only', async () => {
    const timers = manualTimers()
    const time = clock(1_000)
    let attempt = 0
    const polling = createPolling({
      run: async () => {
        attempt += 1
        if (attempt === 2) throw new Error('upstream 503')
      },
      intervalMs: MINUTE,
      timers: timers.api,
      visibility: visibility(true).api,
      clock: time.api,
    })
    polling.start()
    polling.refresh()
    await settle()
    expect(polling.lastSuccessAt()).toBe(1_000)
    time.set(61_000)
    timers.advance(MINUTE)
    await settle()
    expect(attempt).toBe(2)
    expect(polling.lastSuccessAt()).toBe(1_000)
    polling.stop()
  })

  it('clears its timer and its visibility listener on stop', () => {
    const timers = manualTimers()
    const seen = visibility(true)
    const polling = createPolling({
      run: async () => {},
      intervalMs: MINUTE,
      timers: timers.api,
      visibility: seen.api,
      clock: clock(0).api,
    })
    polling.start()
    polling.stop()
    expect(timers.count()).toBe(0)
    expect(seen.listeners()).toBe(0)
  })

  it('sends nothing after stop, even when the page becomes visible', async () => {
    const timers = manualTimers()
    const seen = visibility(false)
    let requests = 0
    const polling = createPolling({
      run: async () => { requests += 1 },
      intervalMs: MINUTE,
      timers: timers.api,
      visibility: seen.api,
      clock: clock(0).api,
    })
    polling.start()
    polling.stop()
    seen.set(true)
    timers.advance(MINUTE)
    await settle()
    expect(requests).toBe(0)
  })
})
