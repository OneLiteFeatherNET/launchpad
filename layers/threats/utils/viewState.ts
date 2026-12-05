import type { BotDetail, RequestOutcome, ThreatStats } from '../types'

export type StatsViewState =
  | { kind: 'loading' }
  | { kind: 'ready', stats: ThreatStats }
  | { kind: 'partial', stats: ThreatStats }
  | { kind: 'empty', stats: ThreatStats }
  | { kind: 'unavailable' }

export type BotViewState =
  | { kind: 'loading' }
  | { kind: 'ready', bot: BotDetail }
  | { kind: 'not-found' }
  | { kind: 'unavailable' }

const COUNTED_TOTALS = ['handshakes',
'statusPings',
'loginAttempts',
'commands',
'chatMessages',
'payloads'] as const

/**
 * The state of the overview. A failed request is never a zero: it is the
 * unavailable state, and no total is shown in its place.
 */
export function statsViewState(outcome: RequestOutcome<ThreatStats>): StatsViewState {
  if (outcome.kind === 'pending') return { kind: 'loading' }
  if (outcome.kind !== 'success') return { kind: 'unavailable' }
  const { stats } = { stats: outcome.value }
  const totals = stats.totals
  const allZero = COUNTED_TOTALS.every(key => totals[key] === 0)
    && (totals.uniqueSources === null || totals.uniqueSources === 0)
  if (allZero) return { kind: 'empty', stats }
  if (totals.uniqueSources === null) return { kind: 'partial', stats }
  return { kind: 'ready', stats }
}

/**
 * The state of a bot page. An address the API does not know (404) and a
 * segment that is no address (400, or not sent at all) show the not-found state.
 */
export function botDetailViewState(outcome: RequestOutcome<BotDetail>): BotViewState {
  switch (outcome.kind) {
    case 'pending':
      return { kind: 'loading' }
    case 'success':
      return { kind: 'ready', bot: outcome.value }
    case 'rejected':
      return { kind: 'not-found' }
    case 'failure':
      return outcome.reason === 'http' && (outcome.status === 404 || outcome.status === 400)
        ? { kind: 'not-found' }
        : { kind: 'unavailable' }
  }
}
