import type { ThreatEntry, ThreatSeries, ThreatSeriesPoint, ThreatStats, ThreatTotals } from '../types'
import {
  hasExactKeys,
  hasKeys,
  isCount,
  isNullableCount,
  isPlain,
  isText,
  isTimestamp,
  listOf,
  MAX_RANKING_ENTRIES,
  oneOf,
  THREAT_RANGES,
  TRAFFIC_KEYS,
} from './contract'

const STATS_KEYS = [
  'generatedAt',
  'range',
  'totals',
  'series',
  'topCountries',
  'topClientBrands',
  'topCommands',
  'protocolVersions',
  'payloadKinds',
]
// Strix 1.4.0 sends these at the top level of the stats. The page does not show them yet.
const STATS_OPTIONAL_KEYS = [
  'linkCapacityBitsPerSecond',
  'peakBitsPerSecond',
  'rateLimitedSources',
  'trafficBasis',
]
const TOTAL_KEYS = [
  'handshakes',
  'statusPings',
  'loginAttempts',
  'commands',
  'chatMessages',
  'payloads',
  'uniqueSources',
]
const SERIES_KEYS = ['step', 'points']
const POINT_KEYS = ['t',
'statusPings',
'logins']
const ENTRY_KEYS = ['key', 'count']
/** The resolution the contract names for each range: 1h, 6h or 1d. */
const SERIES_STEPS = ['1h',
'6h',
'1d'] as const
const MAX_SERIES_POINTS = 1_000

function parseEntry(value: unknown): ThreatEntry | null {
  if (!isPlain(value) || !hasExactKeys(value, ENTRY_KEYS)) return null
  if (!isText(value.key) || !isCount(value.count)) return null
  return { key: value.key, count: value.count }
}

function parseRanking(value: unknown): ThreatEntry[] | null {
  return listOf(value, MAX_RANKING_ENTRIES, parseEntry)
}

function parseTotals(value: unknown): ThreatTotals | null {
  if (!isPlain(value) || !hasKeys(value, TOTAL_KEYS, TRAFFIC_KEYS)) return null
  const counts = TOTAL_KEYS.filter(key => key !== 'uniqueSources')
  if (!counts.every(key => isCount(value[key]))) return null
  if (!isNullableCount(value.uniqueSources)) return null
  return {
    handshakes: value.handshakes as number,
    statusPings: value.statusPings as number,
    loginAttempts: value.loginAttempts as number,
    commands: value.commands as number,
    chatMessages: value.chatMessages as number,
    payloads: value.payloads as number,
    uniqueSources: value.uniqueSources,
  }
}

function parsePoint(value: unknown): ThreatSeriesPoint | null {
  if (!isPlain(value) || !hasExactKeys(value, POINT_KEYS)) return null
  if (!isTimestamp(value.t) || !isCount(value.statusPings) || !isCount(value.logins)) return null
  return { t: value.t, statusPings: value.statusPings, logins: value.logins }
}

function parseSeries(value: unknown): ThreatSeries | null {
  if (!isPlain(value) || !hasExactKeys(value, SERIES_KEYS)) return null
  if (!oneOf(value.step, SERIES_STEPS)) return null
  const points = listOf(value.points, MAX_SERIES_POINTS, parsePoint)
  return points === null ? null : { step: value.step, points }
}

/** Accepts a GET /v1/stats document; null for anything off the contract. */
export function parseThreatStats(value: unknown): ThreatStats | null {
  if (!isPlain(value) || !hasKeys(value, STATS_KEYS, STATS_OPTIONAL_KEYS)) return null
  if (!isTimestamp(value.generatedAt) || !oneOf(value.range, THREAT_RANGES)) return null
  const totals = parseTotals(value.totals)
  const series = parseSeries(value.series)
  const topCountries = parseRanking(value.topCountries)
  const topClientBrands = parseRanking(value.topClientBrands)
  const topCommands = parseRanking(value.topCommands)
  const protocolVersions = parseRanking(value.protocolVersions)
  const payloadKinds = parseRanking(value.payloadKinds)
  if (!totals || !series || !topCountries || !topClientBrands || !topCommands
    || !protocolVersions || !payloadKinds) return null
  return {
    generatedAt: value.generatedAt,
    range: value.range,
    totals,
    series,
    topCountries,
    topClientBrands,
    topCommands,
    protocolVersions,
    payloadKinds,
  }
}
