import type { BotSort, BotStage, GroupBy, GroupSort, ThreatRange } from '../types'
import { BOT_SORTS, BOT_STAGES, GROUP_BYS, GROUP_SORTS, THREAT_RANGES } from './contract'
import { isIpAddress } from './ipAddress'

/** Page size of the bot list and of the feed, in rows. */
export const PAGE_SIZE = 50

/**
 * Rows of the live feed on the overview. The overview is a summary, so it
 * shows only the newest sessions; the bot list is one click away for more.
 */
export const FEED_SIZE = 10

/** Bots shown under a group row: the expansion, not the list. */
export const GROUP_BOTS_SIZE = 20

/** Groups per request. The groups document carries at most this many. */
export const GROUPS_SIZE = 50

/** Values per facet of the overview and the bot list: the top few, not the document. */
export const FACET_SIZE = 8

const SEARCH_LIMIT = 64

export interface GroupsQuery {
  by: GroupBy
  sort: GroupSort
  /** Groups to ask for, at most GROUPS_SIZE. Default: GROUPS_SIZE. */
  limit?: number
}

export interface BotsQuery {
  sort: BotSort
  stage?: BotStage | ''
  asn?: string
  country?: string
  protocol?: string
  brand?: string
  username?: string
  server?: string
  q?: string
  cursor?: string | null
  limit?: number
}

const base = (apiBase: string) => apiBase.replace(/\/+$/, '')

export function statsUrl(apiBase: string, range: ThreatRange): string | null {
  if (!THREAT_RANGES.includes(range)) return null
  return `${base(apiBase)}/v1/stats?range=${range}`
}

/**
 * The bot list URL. Only the stated filters go out. A value the contract does
 * not name is left out, so the API never sees it.
 */
export function botsUrl(apiBase: string, query: BotsQuery): string {
  const params = new URLSearchParams()
  if (BOT_SORTS.includes(query.sort)) params.set('sort', query.sort)
  if (query.stage && BOT_STAGES.includes(query.stage)) params.set('stage', query.stage)
  if (query.asn !== undefined && /^\d+$/.test(query.asn)) params.set('asn', query.asn)
  const country = query.country?.trim() ?? ''
  if (/^[A-Za-z]{2}$/.test(country)) params.set('country', country.toUpperCase())
  if (query.protocol !== undefined && /^\d+$/.test(query.protocol)) params.set('protocol', query.protocol)
  for (const name of ['brand',
'username',
'server'] as const) {
    const value = query[name]?.trim() ?? ''
    if (value !== '' && [...value].length <= SEARCH_LIMIT) params.set(name, value)
  }
  const search = query.q?.trim() ?? ''
  if (search !== '' && [...search].length <= SEARCH_LIMIT) params.set('q', search)
  const limit = query.limit !== undefined && Number.isInteger(query.limit)
    && query.limit >= 1 && query.limit <= PAGE_SIZE
    ? query.limit
    : PAGE_SIZE
  params.set('limit', String(limit))
  if (query.cursor) params.set('cursor', query.cursor)
  return `${base(apiBase)}/v1/bots?${params.toString()}`
}

/** The detail URL of one address. Null for anything that is not an IP address. */
export function botUrl(apiBase: string, ip: string): string | null {
  if (!isIpAddress(ip)) return null
  return `${base(apiBase)}/v1/bots/${encodeURIComponent(ip)}`
}

/** The groups URL. Null for a grouping, sort or limit the contract does not name: no request. */
export function groupsUrl(apiBase: string, query: GroupsQuery): string | null {
  if (!GROUP_BYS.includes(query.by) || !GROUP_SORTS.includes(query.sort)) return null
  const limit = query.limit ?? GROUPS_SIZE
  if (!Number.isInteger(limit) || limit < 1 || limit > GROUPS_SIZE) return null
  return `${base(apiBase)}/v1/groups?by=${query.by}&sort=${query.sort}&limit=${limit}`
}

/**
 * The bot list filtered to one group, for its expansion. Null for `unknown` and
 * for any key that is not an AS number (digits) or a country code (two letters).
 */
export function groupBotsUrl(apiBase: string, by: 'asn' | 'country', key: string): string | null {
  if (by === 'asn') {
    if (!/^\d+$/.test(key)) return null
    return botsUrl(apiBase, { sort: 'last_seen', asn: key, limit: GROUP_BOTS_SIZE })
  }
  if (!/^[A-Z]{2}$/.test(key)) return null
  return botsUrl(apiBase, { sort: 'last_seen', country: key, limit: GROUP_BOTS_SIZE })
}

/** The 24-hour map of source locations. Nothing else is appended: the contract names the range. */
export function threatMapUrl(apiBase: string): string {
  return `${base(apiBase)}/v1/map?range=24h`
}

export function activityUrl(apiBase: string, limit: number = PAGE_SIZE): string {
  return `${base(apiBase)}/v1/activity?limit=${limit}`
}

/** The live stream of bot events (Server-Sent Events). No filter: the browser filters rows. */
export function activityStreamUrl(apiBase: string): string {
  return `${base(apiBase)}/v1/activity/stream`
}

/**
 * The page path of a bot. The only link the threat pages build from data, and
 * it is built from an address that has passed the IP check.
 */
export function botDetailPath(locale: string, ip: string): string | null {
  if (!isIpAddress(ip)) return null
  return `/${locale}/threat-landscape/bots/${encodeURIComponent(ip)}`
}
