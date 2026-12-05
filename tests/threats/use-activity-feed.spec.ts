import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { repoRoot } from '../helpers/sources'

const API_BASE = 'https://api-lanius.onelitefeather.net'

// The composable runs outside Nuxt: its auto-imports are replaced by the Vue
// primitives, the mount hooks are collected here and run by the test.
const mounted = vi.hoisted(() => ({ callbacks: [] as Array<() => void> }))

// The composable's auto-imports resolve to the Nuxt runtime. Only the runtime
// config is replaced; the mount hooks are collected here and run by the test.
vi.mock('#app/nuxt', async (importOriginal) => ({
  ...await importOriginal<Record<string, unknown>>(),
  useRuntimeConfig: () => ({ public: { threatsApiBase: API_BASE } }),
}))

vi.mock('vue', async (importOriginal) => ({
  ...await importOriginal<Record<string, unknown>>(),
  onMounted: (callback: () => void) => { mounted.callbacks.push(callback) },
  onBeforeUnmount: () => {},
}))

const { FEED_INTERVAL_MS, useActivityFeed } = await import('../../layers/threats/composables/useActivityFeed')

const MINUTE = 60_000
const EXPECTED_URL = `${API_BASE}/v1/bots?sort=last_seen&limit=10`
const bots = JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures/bots-asn.json'), 'utf8')) as {
  generatedAt: string
  items: unknown[]
  nextCursor: null
}

interface FakeResponse { ok: boolean, status: number, json: () => Promise<unknown> }

/** Records every URL requested; answers with the body, or the status when a failure is scripted. */
function fakeFetch() {
  const requests: string[] = []
  let failure: number | null = null
  const fetchMock = vi.fn(async (url: string): Promise<FakeResponse> => {
    requests.push(url)
    if (failure !== null) return { ok: false, status: failure, json: async () => ({}) }
    return { ok: true, status: 200, json: async () => bots }
  })
  return {
    fetch: fetchMock,
    requests,
    fail: (status: number) => { failure = status },
  }
}

function mountFeed() {
  const feed = useActivityFeed()
  for (const callback of mounted.callbacks) callback()
  return feed
}

/** Lets resolved requests and their continuations run, and moves the fake clock. */
async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms)
}

beforeEach(() => {
  mounted.callbacks.length = 0
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: () => {},
    removeEventListener: () => {},
  })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useActivityFeed', () => {
  it('keeps the sixty-second poll interval', () => {
    expect(FEED_INTERVAL_MS).toBe(MINUTE)
  })

  it('reads the newest bots by last seen, ten rows, from the bot list', async () => {
    const http = fakeFetch()
    vi.stubGlobal('fetch', http.fetch)
    mountFeed()
    await advance(0)
    expect(http.requests[0]).toBe(EXPECTED_URL)
  })

  it('shows at most ten rows, one per address', async () => {
    const http = fakeFetch()
    vi.stubGlobal('fetch', http.fetch)
    const feed = mountFeed()
    await advance(0)
    expect(feed.items.value).not.toBeNull()
    expect(feed.items.value!.length).toBeLessThanOrEqual(10)
    const addresses = feed.items.value!.map(row => row.ip)
    expect(new Set(addresses).size).toBe(addresses.length)
  })

  it('polls the same URL every sixty seconds and sends nothing in between', async () => {
    const http = fakeFetch()
    vi.stubGlobal('fetch', http.fetch)
    mountFeed()
    await advance(0)
    expect(http.requests).toHaveLength(1)
    await advance(MINUTE - 1)
    expect(http.requests).toHaveLength(1)
    await advance(1)
    expect(http.requests).toHaveLength(2)
    expect(http.requests[1]).toBe(EXPECTED_URL)
  })

  it('keeps the rows of the last success when a poll fails', async () => {
    const http = fakeFetch()
    vi.stubGlobal('fetch', http.fetch)
    const feed = mountFeed()
    await advance(0)
    const shown = feed.items.value
    expect(shown).not.toBeNull()
    http.fail(503)
    await advance(MINUTE)
    expect(feed.items.value).toBe(shown)
    expect(feed.stale.value).toBe(true)
  })
})
