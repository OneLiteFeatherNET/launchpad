import type {
  ActivityFeed,
  ActivityItem,
  BotDetail,
  BotEvent,
  BotList,
  BotSession,
  BotSummary,
} from '../types'
import {
  BOT_STAGES,
  CLIENT_UUID_KINDS,
  EVENT_KINDS,
  hasExactKeys,
  hasKeys,
  isAddress,
  isCount,
  isNullableAsn,
  isNullableCount,
  isNullableText,
  isNullableTimestamp,
  isPlain,
  isText,
  isTimestamp,
  listOf,
  MAX_BOTS_PER_PAGE,
  MAX_EVENTS_PER_SESSION,
  MAX_GROUP_BOTS,
  MAX_RECENT_SESSIONS,
  MAX_USERNAMES,
  nullableOneOf,
  oneOf,
  type Plain,
  TRAFFIC_KEYS,
} from './contract'

// The identity fields of a session come from the Strix change `expose-login-identity`.
// Until every deployment sends them they may be absent, and an absent field reads as null.
const IDENTITY_KEYS = ['clientUuid', 'clientUuidKind']
// Strix 1.4.0 sends the rate-limit state of a bot. The page does not show it yet.
const RATE_LIMIT_KEYS = [
  'rateLimited',
  'rateLimitedSince',
  'rateLimitedUntil',
  'rateLimitOffenses',
]
// Strix sends the approximate location of a bot once `add-bot-coordinates` is deployed.
// A bot row, a bot detail and an activity item may carry the pair; it is absent until then.
const COORDINATE_KEYS = ['lat', 'lon']
// The optional keys a bot row and a bot detail may carry beyond the contract.
const BOT_OPTIONAL_KEYS = [...TRAFFIC_KEYS,
...RATE_LIMIT_KEYS,
...COORDINATE_KEYS]
const SESSION_OPTIONAL_KEYS = [...IDENTITY_KEYS, ...TRAFFIC_KEYS]

// The bot keys are shared by a list row and a detail; the detail adds its sessions.
const BOT_KEYS = [
  'ip',
  'asn',
  'asOrg',
  'country',
  'firstSeen',
  'lastSeen',
  'sessions',
  'maxStage',
  'lastBrand',
  'usernames',
]
const LIST_KEYS = ['generatedAt',
'items',
'nextCursor']
const DETAIL_KEYS = ['generatedAt',
...BOT_KEYS,
'recentSessions']
const SESSION_KEYS = [
  'sessionId',
  'startedAt',
  'endedAt',
  'durationMs',
  'protocolVersion',
  'intent',
  'serverAddress',
  'username',
  'brand',
  'stage',
]
const DETAIL_SESSION_KEYS = [...SESSION_KEYS, 'events']
const EVENT_ROW_KEYS = ['t',
'event',
'command',
'text',
'payloadKind',
'payloadSource']
const ACTIVITY_KEYS = ['generatedAt', 'items']
const ACTIVITY_ITEM_KEYS = [...SESSION_KEYS,
'ip',
'country',
'asn',
'asOrg']
const ACTIVITY_ITEM_OPTIONAL_KEYS = [...SESSION_OPTIONAL_KEYS, ...COORDINATE_KEYS]

interface Coordinates {
  lat?: number | null
  lon?: number | null
}

function isCoordinate(value: unknown, limit: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit
}

/**
 * The optional location of a row. Both keys absent gives no location; both null
 * gives a null location; one key alone, a key out of range, or a text value is a
 * contract violation and returns null, which rejects the whole row.
 */
function parseCoordinates(value: Plain): Coordinates | null {
  const present = COORDINATE_KEYS.filter(key => Object.hasOwn(value, key))
  if (present.length === 0) return {}
  if (present.length === 1) return null
  const { lat, lon } = value
  if (lat === null && lon === null) return { lat: null, lon: null }
  if (!isCoordinate(lat, 90) || !isCoordinate(lon, 180)) return null
  return { lat, lon }
}

function parseBotFields(value: Plain): BotSummary | null {
  if (!isAddress(value.ip) || !isNullableAsn(value.asn) || !isNullableText(value.asOrg)) return null
  const coordinates = parseCoordinates(value)
  if (coordinates === null) return null
  if (!isNullableText(value.country) || !isTimestamp(value.firstSeen)) return null
  if (!isTimestamp(value.lastSeen) || !isCount(value.sessions)) return null
  if (!nullableOneOf(value.maxStage, BOT_STAGES) || !isNullableText(value.lastBrand)) return null
  const usernames = listOf(value.usernames, MAX_USERNAMES, item => (isText(item) ? item : null))
  if (usernames === null) return null
  return {
    ip: value.ip,
    asn: value.asn,
    asOrg: value.asOrg,
    country: value.country,
    firstSeen: value.firstSeen,
    lastSeen: value.lastSeen,
    sessions: value.sessions,
    maxStage: value.maxStage,
    lastBrand: value.lastBrand,
    usernames,
    ...coordinates,
  }
}

function parseBotRow(value: unknown): BotSummary | null {
  if (!isPlain(value) || !hasKeys(value, BOT_KEYS, BOT_OPTIONAL_KEYS)) return null
  return parseBotFields(value)
}

/** Accepts one bot row, as the list or a `bot` stream event carries it; null otherwise. */
export function parseBotSummary(value: unknown): BotSummary | null {
  return parseBotRow(value)
}

function parseEvent(value: unknown): BotEvent | null {
  if (!isPlain(value) || !hasExactKeys(value, EVENT_ROW_KEYS)) return null
  if (!isTimestamp(value.t) || !oneOf(value.event, EVENT_KINDS)) return null
  const fields = ['command',
'text',
'payloadKind',
'payloadSource'] as const
  if (!fields.every(field => isNullableText(value[field]))) return null
  return {
    t: value.t,
    event: value.event,
    command: value.command as string | null,
    text: value.text as string | null,
    payloadKind: value.payloadKind as string | null,
    payloadSource: value.payloadSource as string | null,
  }
}

function parseSession(value: unknown): BotSession | null {
  if (!isPlain(value) || !hasKeys(value, DETAIL_SESSION_KEYS, SESSION_OPTIONAL_KEYS)) return null
  const common = parseSessionFields(value)
  if (common === null) return null
  const events = listOf(value.events, MAX_EVENTS_PER_SESSION, parseEvent)
  return events === null ? null : { ...common, events }
}

/** The fields a session and an activity item share, with the nullable ones left as null. */
function parseSessionFields(value: Plain): Omit<BotSession, 'events'> | null {
  if (!isText(value.sessionId) || !isTimestamp(value.startedAt)) return null
  if (!isNullableTimestamp(value.endedAt) || !isNullableCount(value.durationMs)) return null
  if (!isNullableText(value.protocolVersion) || !isNullableText(value.intent)) return null
  if (!isNullableText(value.serverAddress) || !isNullableText(value.username)) return null
  if (!isNullableText(value.brand) || !nullableOneOf(value.stage, BOT_STAGES)) return null
  const clientUuid = value.clientUuid ?? null
  const clientUuidKind = value.clientUuidKind ?? null
  if (!isNullableClientUuid(clientUuid)) return null
  if (!nullableOneOf(clientUuidKind, CLIENT_UUID_KINDS)) return null
  return {
    sessionId: value.sessionId,
    startedAt: value.startedAt,
    endedAt: value.endedAt,
    durationMs: value.durationMs,
    protocolVersion: value.protocolVersion,
    intent: value.intent,
    serverAddress: value.serverAddress,
    username: value.username,
    clientUuid,
    clientUuidKind,
    brand: value.brand,
    stage: value.stage,
  }
}

/** Eight hexadecimal characters, as the API sends the start of a client UUID. */
function isNullableClientUuid(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && /^[0-9a-f]{8}$/i.test(value))
}

function parseActivityItem(value: unknown): ActivityItem | null {
  if (!isPlain(value) || !hasKeys(value, ACTIVITY_ITEM_KEYS, ACTIVITY_ITEM_OPTIONAL_KEYS)) {
    return null
  }
  const session = parseSessionFields(value)
  if (session === null || !isAddress(value.ip)) return null
  if (!isNullableText(value.country) || !isNullableAsn(value.asn)) return null
  if (!isNullableText(value.asOrg)) return null
  const coordinates = parseCoordinates(value)
  if (coordinates === null) return null
  return {
    ...session,
    ip: value.ip,
    country: value.country,
    asn: value.asn,
    asOrg: value.asOrg,
    ...coordinates,
  }
}

/** Accepts a GET /v1/bots document, or returns null for anything that differs from the contract. */
export function parseBotList(value: unknown): BotList | null {
  return parseBotPage(value, MAX_BOTS_PER_PAGE)
}

/** Accepts the GET /v1/bots document of a group expansion: at most twenty bots. */
export function parseBotExpansion(value: unknown): BotList | null {
  return parseBotPage(value, MAX_GROUP_BOTS)
}

function parseBotPage(value: unknown, max: number): BotList | null {
  if (!isPlain(value) || !hasExactKeys(value, LIST_KEYS)) return null
  if (!isTimestamp(value.generatedAt) || !isNullableText(value.nextCursor)) return null
  const items = listOf(value.items, max, parseBotRow)
  if (items === null) return null
  return { generatedAt: value.generatedAt, items, nextCursor: value.nextCursor }
}

/** Accepts a GET /v1/bots/{ip} document; null for anything off the contract. */
export function parseBotDetail(value: unknown): BotDetail | null {
  if (!isPlain(value) || !hasKeys(value, DETAIL_KEYS, BOT_OPTIONAL_KEYS)) return null
  if (!isTimestamp(value.generatedAt)) return null
  const bot = parseBotFields(value)
  const recentSessions = listOf(value.recentSessions, MAX_RECENT_SESSIONS, parseSession)
  if (bot === null || recentSessions === null) return null
  return { generatedAt: value.generatedAt, ...bot, recentSessions }
}

/** Accepts a GET /v1/activity document; null for anything off the contract. */
export function parseActivityFeed(value: unknown): ActivityFeed | null {
  if (!isPlain(value) || !hasExactKeys(value, ACTIVITY_KEYS)) return null
  if (!isTimestamp(value.generatedAt)) return null
  const items = listOf(value.items, MAX_BOTS_PER_PAGE, parseActivityItem)
  return items === null ? null : { generatedAt: value.generatedAt, items }
}
