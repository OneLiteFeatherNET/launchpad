import { describe, expect, it } from 'vitest'
import type { BotSummary } from '../../layers/threats/types'
import { useLiveStream, type EventSourceLike, type LiveStreamDeps } from '../../layers/threats/composables/useLiveStream'

const STREAM_URL = 'https://api-lanius.onelitefeather.net/v1/activity/stream'
const MINUTE = 60_000

const bot = (ip: string): BotSummary => ({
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
})

/** A fake EventSource: records every instance and lets the test emit events on it. */
function fakeEventSource() {
  const instances: FakeStream[] = []
  class FakeStream implements EventSourceLike {
    closed = false
    private listeners = new Map<string, Array<(event: { data?: unknown }) => void>>()
    constructor(readonly url: string) {
      instances.push(this)
    }
    addEventListener(type: string, listener: (event: { data?: unknown }) => void) {
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
    }
    close() {
      this.closed = true
    }
    emit(type: string, data?: unknown) {
      for (const listener of this.listeners.get(type) ?? []) listener({ data })
    }
  }
  return { Source: FakeStream, instances }
}

/** Timers that move only when a test advances them. */
function manualTimers() {
  let nextHandle = 1
  let elapsed = 0
  const timers = new Map<number, { due: number; every: number; run: () => void }>()
  return {
    api: {
      set(callback: () => void, ms: number) {
        const handle = nextHandle++
        timers.set(handle, { due: elapsed + ms, every: ms, run: callback })
        return handle
      },
      clear(handle: unknown) {
        timers.delete(handle as number)
      },
    },
    advance(ms: number) {
      const end = elapsed + ms
      while (true) {
        const next = [...timers.values()].sort((a, b) => a.due - b.due)[0]
        if (!next || next.due > end) break
        elapsed = next.due
        next.due += next.every
        next.run()
      }
      elapsed = end
    },
  }
}

function visibility(initial: boolean) {
  let visible = initial
  const listeners = new Set<() => void>()
  return {
    api: {
      isVisible: () => visible,
      subscribe(listener: () => void) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
    },
    set(next: boolean) {
      visible = next
      for (const listener of [...listeners]) listener()
    },
  }
}

/** Frames are queued, and run only when a test flushes them. */
function manualFrames() {
  let queued: Array<() => void> = []
  return {
    api: (callback: () => void) => { queued.push(callback) },
    flush() {
      const run = queued
      queued = []
      for (const callback of run) callback()
    },
  }
}

/** Lets resolved requests finish, so the next request is not skipped as overlapping. */
async function settle() {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
}

function setup(options: { visible?: boolean, withEventSource?: boolean } = {}) {
  const { withEventSource = true } = options
  const source = fakeEventSource()
  const timers = manualTimers()
  const page = visibility(options.visible ?? true)
  const frames = manualFrames()
  const polls = { count: 0 }
  const applied: BotSummary[][] = []
  const deps: LiveStreamDeps = {
    timers: timers.api,
    visibility: page.api,
    clock: { now: () => 0 },
    frame: frames.api,
    eventSource: withEventSource ? source.Source as unknown as LiveStreamDeps['eventSource'] : null,
  }
  const stream = useLiveStream({
    streamUrl: STREAM_URL,
    intervalMs: MINUTE,
    poll: async () => { polls.count += 1 },
    apply: (bots) => { applied.push(bots) },
    deps,
  })
  return { stream, source, timers, page, frames, polls, applied }
}

describe('useLiveStream: the stream follows the visibility', () => {
  it('opens the stream when the page is visible', () => {
    const { stream, source } = setup({ visible: true })
    stream.start()
    expect(source.instances).toHaveLength(1)
    expect(source.instances[0]!.url).toBe(STREAM_URL)
  })

  it('closes the stream when the page is hidden', () => {
    const { stream, source, page } = setup({ visible: true })
    stream.start()
    page.set(false)
    expect(source.instances[0]!.closed).toBe(true)
  })

  it('reopens the stream when the page is visible again', () => {
    const { stream, source, page } = setup({ visible: true })
    stream.start()
    page.set(false)
    page.set(true)
    expect(source.instances).toHaveLength(2)
    expect(source.instances[1]!.closed).toBe(false)
  })

  it('sends nothing to the stream URL while the page is hidden', () => {
    const { stream, source, timers } = setup({ visible: false })
    stream.start()
    timers.advance(5 * MINUTE)
    expect(source.instances).toHaveLength(0)
  })
})

describe('useLiveStream: the live flag', () => {
  it('is false until the stream reports that it is connected', () => {
    const { stream, source } = setup()
    stream.start()
    expect(stream.live.value).toBe(false)
    source.instances[0]!.emit('open')
    expect(stream.live.value).toBe(true)
  })

  it('is false again once the page is hidden', () => {
    const { stream, source, page } = setup()
    stream.start()
    source.instances[0]!.emit('open')
    page.set(false)
    expect(stream.live.value).toBe(false)
  })

  it('is false after an error', () => {
    const { stream, source } = setup()
    stream.start()
    source.instances[0]!.emit('open')
    source.instances[0]!.emit('error')
    expect(stream.live.value).toBe(false)
  })
})

describe('useLiveStream: fallback to polling', () => {
  it('switches to polling on an error and keeps the stream closed', async () => {
    const { stream, source, timers, polls } = setup()
    stream.start()
    await settle()
    source.instances[0]!.emit('error')
    await settle()
    expect(stream.polling.value).toBe(true)
    expect(source.instances[0]!.closed).toBe(true)
    const requestsAfterError = polls.count
    timers.advance(MINUTE)
    await settle()
    expect(polls.count).toBe(requestsAfterError + 1)
    expect(source.instances).toHaveLength(1)
  })

  it('starts the polling at once when the browser has no EventSource', async () => {
    const { stream, polls, timers } = setup({ withEventSource: false })
    stream.start()
    await settle()
    expect(stream.polling.value).toBe(true)
    expect(stream.live.value).toBe(false)
    expect(polls.count).toBe(1)
    timers.advance(MINUTE)
    await settle()
    expect(polls.count).toBe(2)
  })

  it('fetches the rows when the stream connects, so events missed before are not lost', async () => {
    const { stream, polls } = setup()
    stream.start()
    await settle()
    expect(polls.count).toBe(1)
    stream.refresh()
    await settle()
    expect(polls.count).toBe(2)
  })

  it('stops the stream and the polling on stop()', () => {
    const { stream, source, timers, polls } = setup({ withEventSource: false })
    stream.start()
    stream.stop()
    const before = polls.count
    timers.advance(5 * MINUTE)
    expect(polls.count).toBe(before)
    expect(source.instances).toHaveLength(0)
  })
})

describe('useLiveStream: bot events', () => {
  it('applies the parsed bots of one frame together, in arrival order', () => {
    const { stream, source, frames, applied } = setup()
    stream.start()
    const stream0 = source.instances[0]!
    stream0.emit('open')
    stream0.emit('bot', JSON.stringify(bot('203.0.113.1')))
    stream0.emit('bot', JSON.stringify(bot('198.51.100.9')))
    expect(applied).toHaveLength(0)
    frames.flush()
    expect(applied).toHaveLength(1)
    expect(applied[0]!.map(row => row.ip)).toEqual(['203.0.113.1', '198.51.100.9'])
  })

  it('drops an event that is not valid JSON or not a bot row', () => {
    const { stream, source, frames, applied } = setup()
    stream.start()
    const stream0 = source.instances[0]!
    stream0.emit('open')
    stream0.emit('bot', '{not json')
    stream0.emit('bot', JSON.stringify({ ip: 'not-an-address' }))
    frames.flush()
    expect(applied).toHaveLength(0)
  })
})
