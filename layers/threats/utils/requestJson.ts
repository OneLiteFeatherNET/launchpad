import type { RequestOutcome } from '../types'

/** Ten seconds, then the request is aborted and the unavailable state is shown. */
export const REQUEST_TIMEOUT_MS = 10_000

/**
 * One browser request for a Strix document. Every failure becomes an outcome,
 * never a throw, and an answer is only a success when the guard accepts it.
 */
export async function requestJson<T>(
  url: string,
  parse: (value: unknown) => T | null,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<RequestOutcome<T>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json' } })
    if (!response.ok) return { kind: 'failure', reason: 'http', status: response.status }
    let body: unknown
    try {
      body = await response.json()
    } catch {
      return { kind: 'failure', reason: 'invalid' }
    }
    const value = parse(body)
    return value === null ? { kind: 'failure', reason: 'invalid' } : { kind: 'success', value }
  } catch {
    return { kind: 'failure', reason: controller.signal.aborted ? 'timeout' : 'network' }
  } finally {
    clearTimeout(timer)
  }
}
