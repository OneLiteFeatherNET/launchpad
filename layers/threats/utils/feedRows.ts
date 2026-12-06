import type { BotList, BotSummary } from '../types'
import { FEED_SIZE } from './urls'

/**
 * The rows of the overview's feed: the bot list's first page, one row per
 * address, at most FEED_SIZE rows. The first occurrence of an address wins and
 * later duplicates are dropped. The cursor is not followed.
 */
export function feedRows(list: BotList): BotSummary[] {
  const seen = new Set<string>()
  const rows: BotSummary[] = []
  for (const bot of list.items) {
    if (rows.length >= FEED_SIZE) break
    if (seen.has(bot.ip)) continue
    seen.add(bot.ip)
    rows.push(bot)
  }
  return rows
}
