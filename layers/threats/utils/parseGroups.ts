import type { GroupBy, GroupDocument, GroupItem } from '../types'
import {
  BOT_STAGES,
  GROUP_BYS,
  hasExactKeys,
  isCount,
  isNullableAsn,
  isNullableText,
  isPlain,
  isText,
  isTimestamp,
  listOf,
  MAX_GROUPS,
  nullableOneOf,
  oneOf,
  type Plain,
} from './contract'

const DOCUMENT_KEYS = ['generatedAt',
'by',
'items']
const ITEM_KEYS = [
  'key',
  'asn',
  'asOrg',
  'country',
  'protocolVersion',
  'bots',
  'sessions',
  'firstSeen',
  'lastSeen',
  'maxStage',
]
const UNKNOWN_KEY = 'unknown'
const AS_KEY = /^\d+$/
const COUNTRY_KEY = /^[A-Z]{2}$/
const PROTOCOL_KEY = /^-?\d+$/

function isProtocolVersion(value: unknown): value is number | null {
  return value === null || Number.isSafeInteger(value)
}

/**
 * The key must match the grouping, and the identity fields the grouping does
 * not use must be null. `unknown` carries no identity at all.
 */
function identityFits(item: Plain, by: GroupBy): boolean {
  const key = item.key as string
  if (key === UNKNOWN_KEY) {
    return item.asn === null && item.asOrg === null && item.country === null
      && item.protocolVersion === null
  }
  if (by === 'asn') {
    return AS_KEY.test(key) && item.asn === Number(key)
      && item.country === null && item.protocolVersion === null
  }
  if (by === 'country') {
    return COUNTRY_KEY.test(key) && item.country === key && item.asn === null && item.asOrg === null
      && item.protocolVersion === null
  }
  return PROTOCOL_KEY.test(key) && item.protocolVersion === Number(key) && item.asn === null
    && item.asOrg === null && item.country === null
}

function parseGroupItem(value: unknown, by: GroupBy): GroupItem | null {
  if (!isPlain(value) || !hasExactKeys(value, ITEM_KEYS)) return null
  if (!isText(value.key) || !isNullableAsn(value.asn) || !isNullableText(value.asOrg)) return null
  if (!isNullableText(value.country) || !isProtocolVersion(value.protocolVersion)) return null
  if (!isCount(value.bots) || !isCount(value.sessions)) return null
  if (!isTimestamp(value.firstSeen) || !isTimestamp(value.lastSeen)) return null
  if (Date.parse(value.lastSeen) < Date.parse(value.firstSeen)) return null
  if (!nullableOneOf(value.maxStage, BOT_STAGES)) return null
  if (!identityFits(value, by)) return null
  return {
    key: value.key,
    asn: value.asn,
    asOrg: value.asOrg,
    country: value.country,
    protocolVersion: value.protocolVersion,
    bots: value.bots,
    sessions: value.sessions,
    firstSeen: value.firstSeen,
    lastSeen: value.lastSeen,
    maxStage: value.maxStage,
  }
}

/**
 * Accepts a GET /v1/groups document; null for anything off the contract. When
 * `expected` is given, the document must answer that grouping and no other.
 */
export function parseGroups(value: unknown, expected?: GroupBy): GroupDocument | null {
  if (!isPlain(value) || !hasExactKeys(value, DOCUMENT_KEYS)) return null
  if (!isTimestamp(value.generatedAt) || !oneOf(value.by, GROUP_BYS)) return null
  const by = value.by
  if (expected !== undefined && by !== expected) return null
  const items = listOf(value.items, MAX_GROUPS, item => parseGroupItem(item, by))
  return items === null ? null : { generatedAt: value.generatedAt, by, items }
}
