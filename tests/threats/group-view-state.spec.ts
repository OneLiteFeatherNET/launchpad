import { describe, expect, it } from 'vitest'
import { groupViewState } from '../../layers/threats/utils/groupViewState'
import type { GroupDocument, GroupItem, RequestOutcome } from '../../layers/threats/types'

const group = (key: string): GroupItem => ({
  key,
  asn: null,
  asOrg: null,
  country: null,
  protocolVersion: null,
  bots: 1,
  sessions: 1,
  firstSeen: '2026-12-05T10:00:00Z',
  lastSeen: '2026-12-05T11:00:00Z',
  maxStage: null,
})

const document = (count: number): GroupDocument => ({
  generatedAt: '2026-12-05T12:00:00Z',
  by: 'country',
  items: Array.from({ length: count }, (_, index) => group(String(index))),
})

describe('groupViewState', () => {
  it('is loading while the request is pending', () => {
    expect(groupViewState({ kind: 'pending' }).kind).toBe('loading')
  })

  it('is ready for a valid document', () => {
    const state = groupViewState({ kind: 'success', value: document(3) })
    expect(state.kind).toBe('ready')
  })

  it('is empty for a document without items', () => {
    expect(groupViewState({ kind: 'success', value: document(0) }).kind).toBe('empty')
  })

  it.each([
    ['a network error', { kind: 'failure', reason: 'network' }],
    ['an HTTP 404', { kind: 'failure', reason: 'http', status: 404 }],
    ['an HTTP 5xx', { kind: 'failure', reason: 'http', status: 503 }],
    ['a timeout', { kind: 'failure', reason: 'timeout' }],
    ['an invalid document', { kind: 'failure', reason: 'invalid' }],
  ] as Array<[string, RequestOutcome<GroupDocument>]>)('is unavailable after %s', (_, outcome) => {
    expect(groupViewState(outcome).kind).toBe('unavailable')
  })

  it('sets truncated for a document of fifty groups', () => {
    const state = groupViewState({ kind: 'success', value: document(50) })
    expect(state).toMatchObject({ kind: 'ready', truncated: true })
  })

  it('does not set truncated below fifty groups', () => {
    const state = groupViewState({ kind: 'success', value: document(49) })
    expect(state).toMatchObject({ kind: 'ready', truncated: false })
  })
})
