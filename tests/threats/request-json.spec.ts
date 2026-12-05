import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestJson, REQUEST_TIMEOUT_MS } from '../../layers/threats/utils/requestJson'

const accept = (value: unknown) => (typeof value === 'object' && value !== null ? value as { ok: true } : null)

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

describe('requestJson', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('is a success for a 200 answer that the guard accepts', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respond(200, { ok: true })))
    await expect(requestJson('https://example.test/v1/x', accept)).resolves.toEqual({ kind: 'success', value: { ok: true } })
  })

  it('reports the HTTP status of an error answer', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respond(503, { error: 'down' })))
    await expect(requestJson('https://example.test/v1/x', accept)).resolves.toEqual({ kind: 'failure', reason: 'http', status: 503 })
  })

  it('reports a network error when fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(requestJson('https://example.test/v1/x', accept)).resolves.toEqual({ kind: 'failure', reason: 'network' })
  })

  it('reports an invalid document when the guard rejects it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respond(200, 'not an object')))
    await expect(requestJson('https://example.test/v1/x', accept)).resolves.toEqual({ kind: 'failure', reason: 'invalid' })
  })

  it('reports an invalid document when the body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>', { status: 200 })))
    await expect(requestJson('https://example.test/v1/x', accept)).resolves.toEqual({ kind: 'failure', reason: 'invalid' })
  })

  it('aborts after ten seconds and reports a timeout', async () => {
    expect(REQUEST_TIMEOUT_MS).toBe(10_000)
    vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    })))
    const outcome = requestJson('https://example.test/v1/x', accept)
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS)
    await expect(outcome).resolves.toEqual({ kind: 'failure', reason: 'timeout' })
  })
})
