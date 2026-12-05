import type { BotSort, BotStage, ThreatRange } from '../types'
import { BOT_SORTS, BOT_STAGES, THREAT_RANGES } from './contract'
import { isIpAddress } from './ipAddress'

/** Page size of the bot list and of the feed, in rows. */
export const PAGE_SIZE = 50

/**
 * Rows of the live feed on the overview. The overview is a summary, so it
 * shows only the newest sessions; the bot list is one click away for more.
 */
export const FEED_SIZE = 10

const SEARCH_LIMIT = 64

export interface BotsQuery {
  sort: BotSort
  stage?: BotStage | ''
  country?: string
  q?: string
  cursor?: string | null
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
  const country = query.country?.trim() ?? ''
  if (/^[A-Za-z]{2}$/.test(country)) params.set('country', country.toUpperCase())
  const search = query.q?.trim() ?? ''
  if (search !== '' && [...search].length <= SEARCH_LIMIT) params.set('q', search)
  params.set('limit', String(PAGE_SIZE))
  if (query.cursor) params.set('cursor', query.cursor)
  return `${base(apiBase)}/v1/bots?${params.toString()}`
}

/** The detail URL of one address. Null for anything that is not an IP address. */
export function botUrl(apiBase: string, ip: string): string | null {
  if (!isIpAddress(ip)) return null
  return `${base(apiBase)}/v1/bots/${encodeURIComponent(ip)}`
}

export function activityUrl(apiBase: string, limit: number = PAGE_SIZE): string {
  return `${base(apiBase)}/v1/activity?limit=${limit}`
}

/**
 * The page path of a bot. The only link the threat pages build from data, and
 * it is built from an address that has passed the IP check.
 */
export function botDetailPath(locale: string, ip: string): string | null {
  if (!isIpAddress(ip)) return null
  return `/${locale}/threat-landscape/bots/${encodeURIComponent(ip)}`
}
