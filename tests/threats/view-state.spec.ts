import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { botDetailViewState, statsViewState } from '../../layers/threats/utils/viewState'
import type { BotDetail, ThreatStats } from '../../layers/threats/types'
import { repoRoot } from '../helpers/sources'

function load<T>(name: string): T {
  return JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures', name), 'utf8')) as T
}

const stats = (): ThreatStats => load<ThreatStats>('stats-7d.json')
const detail = (): BotDetail => load<BotDetail>('bot-detail.json')

describe('statsViewState', () => {
  it('is loading while the request is pending', () => {
    expect(statsViewState({ kind: 'pending' }).kind).toBe('loading')
  })

  it('is ready for a valid document', () => {
    expect(statsViewState({ kind: 'success', value: stats() }).kind).toBe('ready')
  })

  it('is empty when every total of the range is zero', () => {
    const body = stats()
    for (const key of Object.keys(body.totals) as Array<keyof ThreatStats['totals']>) {
      (body.totals as unknown as Record<string, number | null>)[key] = 0
    }
    expect(statsViewState({ kind: 'success', value: body }).kind).toBe('empty')
  })

  it('is partial when only uniqueSources is null', () => {
    const body = stats()
    body.totals.uniqueSources = null
    expect(statsViewState({ kind: 'success', value: body }).kind).toBe('partial')
  })

  it('is unavailable after a network error', () => {
    expect(statsViewState({ kind: 'failure', reason: 'network' }).kind).toBe('unavailable')
  })

  it('is unavailable after an HTTP error', () => {
    expect(statsViewState({ kind: 'failure', reason: 'http', status: 503 }).kind).toBe('unavailable')
  })

  it('is unavailable after a timeout', () => {
    expect(statsViewState({ kind: 'failure', reason: 'timeout' }).kind).toBe('unavailable')
  })

  it('is unavailable for a document that does not match the contract', () => {
    expect(statsViewState({ kind: 'failure', reason: 'invalid' }).kind).toBe('unavailable')
  })

  it('never shows a zero in place of a failed measurement', () => {
    const state = statsViewState({ kind: 'failure', reason: 'http', status: 503 })
    expect(JSON.stringify(state)).not.toMatch(/"(handshakes|statusPings)":0/)
  })
})

describe('botDetailViewState', () => {
  it('is loading while the request is pending', () => {
    expect(botDetailViewState({ kind: 'pending' }).kind).toBe('loading')
  })

  it('is ready for a known bot', () => {
    expect(botDetailViewState({ kind: 'success', value: detail() }).kind).toBe('ready')
  })

  it('is not-found for a 404 body', () => {
    expect(botDetailViewState({ kind: 'failure', reason: 'http', status: 404 }).kind).toBe('not-found')
  })

  it('is not-found for a 400 answer, which the API gives for a segment that is no address', () => {
    expect(botDetailViewState({ kind: 'failure', reason: 'http', status: 400 }).kind).toBe('not-found')
  })

  it('is not-found without any request for a segment that is not an IP address', () => {
    expect(botDetailViewState({ kind: 'rejected' }).kind).toBe('not-found')
  })

  it('is unavailable for a server error', () => {
    expect(botDetailViewState({ kind: 'failure', reason: 'http', status: 503 }).kind).toBe('unavailable')
  })
})
