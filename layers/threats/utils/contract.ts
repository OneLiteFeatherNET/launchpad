import type {
  BotSort,
  BotStage,
  ClientUuidKind,
  EventKind,
  GroupBy,
  GroupSort,
  SimulationInteractionKey,
  ThreatRange,
} from '../types'
import { isIpAddress } from './ipAddress'

// Values of the Strix contract and the shape checks shared by every guard.
// A document that does not match is rejected as a whole, never half-rendered.

export const THREAT_RANGES: readonly ThreatRange[] = ['24h',
'7d',
'30d']
export const BOT_SORTS: readonly BotSort[] = ['last_seen',
'first_seen',
'sessions']
export const BOT_STAGES: readonly BotStage[] = ['ping',
'login',
'chat_or_command',
'payload']
export const CLIENT_UUID_KINDS: readonly ClientUuidKind[] = ['offline', 'other']
export const GROUP_BYS: readonly GroupBy[] = ['asn',
'country',
'protocol']
export const GROUP_SORTS: readonly GroupSort[] = ['bots',
'sessions',
'last_seen']
/** The six reactions of bots to the simulated players, in the fixed order of the contract. */
export const SIMULATION_INTERACTION_KEYS: readonly SimulationInteractionKey[] = [
  'mention',
  'whisper',
  'reply',
  'plugins',
  'version',
  'op_command',
]
export const EVENT_KINDS: readonly EventKind[] = [
  'handshake',
  'login',
  'client_brand',
  'chat',
  'command',
  'payload',
  'disconnect',
]

/** Limits the contract states: five usernames, twenty sessions, ten ranking entries. */
export const MAX_USERNAMES = 5
export const MAX_RECENT_SESSIONS = 20
export const MAX_RANKING_ENTRIES = 10
export const MAX_EVENTS_PER_SESSION = 200
export const MAX_BOTS_PER_PAGE = 100
/** Groups per document and bots per group expansion, as the groups contract states. */
export const MAX_GROUPS = 50
export const MAX_GROUP_BOTS = 20

// Strix 1.4.0 sends byte counters on totals, sessions and activity items; not shown yet.
export const TRAFFIC_KEYS = ['bytesIn', 'bytesOut']

export type Plain = Record<string, unknown>

export function isPlain(value: unknown): value is Plain {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The object has exactly these keys: no missing key and no unknown one. */
export function hasExactKeys(value: Plain, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}

/**
 * The object has every required key and no key outside the required and optional
 * ones. An optional key may be absent; a present one is checked like any other.
 */
export function hasKeys(
  value: Plain,
  required: readonly string[],
  optional: readonly string[] = [],
): boolean {
  const allowed = [...required, ...optional]
  return required.every(key => Object.hasOwn(value, key))
    && Object.keys(value).every(key => allowed.includes(key))
}

export function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0
}

export function isNullableCount(value: unknown): value is number | null {
  return value === null || isCount(value)
}

export function isText(value: unknown): value is string {
  return typeof value === 'string'
}

export function isNullableText(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

export function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

export function isNullableTimestamp(value: unknown): value is string | null {
  return value === null || isTimestamp(value)
}

export function isAddress(value: unknown): value is string {
  return typeof value === 'string' && isIpAddress(value)
}

export function isNullableAsn(value: unknown): value is number | null {
  return value === null || isCount(value)
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
}

export function nullableOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T | null {
  return value === null || oneOf(value, allowed)
}

/** Maps every item of a list; null when the value is no list, too long, or an item fails. */
export function listOf<T>(
  value: unknown,
  max: number,
  parseItem: (item: unknown) => T | null,
): T[] | null {
  if (!Array.isArray(value) || value.length > max) return null
  const items: T[] = []
  for (const element of value) {
    const parsed = parseItem(element)
    if (parsed === null) return null
    items.push(parsed)
  }
  return items
}
