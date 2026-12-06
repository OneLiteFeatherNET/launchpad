import type { BotSummary } from '../types'
import type { BotListQuery } from './botListController'

/**
 * Whether a bot row fits the active filters of the bot list. The live stream
 * uses the same rule, so a streamed row appears only where a fresh list would
 * show it. A filter the summary cannot answer (protocol, server) rejects the row.
 */
export function botMatchesFilters(query: BotListQuery, bot: BotSummary): boolean {
  if (query.stage && bot.maxStage !== query.stage) return false
  if (query.country && bot.country !== query.country.toUpperCase()) return false
  if (query.asn && String(bot.asn) !== query.asn) return false
  if (query.protocol || query.server) return false
  if (query.brand && bot.lastBrand?.toLowerCase() !== query.brand.trim().toLowerCase()) return false
  const username = query.username?.trim().toLowerCase() ?? ''
  if (username !== '' && !bot.usernames.some(name => name.toLowerCase() === username)) return false
  const search = query.q.trim().toLowerCase()
  if (search === '') return true
  return [bot.ip,
bot.asOrg ?? '',
bot.lastBrand ?? '',
...bot.usernames]
    .some(text => text.toLowerCase().includes(search))
}
