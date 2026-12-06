import type { BotSummary } from '../types'

/**
 * One `bot` event merged into the rows on screen. An address already shown has
 * its row replaced in place. A new address goes to the top only when the
 * predicate accepts it, and the result never has more rows than `size`. The
 * input is not changed.
 */
export function mergeStreamBot(
  rows: readonly BotSummary[],
  bot: BotSummary,
  matches: (bot: BotSummary) => boolean,
  size: number,
): BotSummary[] {
  const index = rows.findIndex(row => row.ip === bot.ip)
  if (index !== -1) {
    const replaced = rows.slice()
    replaced[index] = bot
    return replaced
  }
  if (!matches(bot)) return rows.slice()
  return [bot, ...rows].slice(0, size)
}

/**
 * A fresh first page of the bot list, merged into the rows already shown: the
 * page's rows go on top in the page's order, the rows below it stay, and the
 * result never has more rows than `size`.
 */
export function mergeFirstPage(
  rows: readonly BotSummary[],
  page: readonly BotSummary[],
  size: number,
): BotSummary[] {
  const seen = new Set<string>()
  const head: BotSummary[] = []
  for (const bot of page) {
    if (seen.has(bot.ip)) continue
    seen.add(bot.ip)
    head.push(bot)
  }
  const tail = rows.filter(row => !seen.has(row.ip))
  return [...head, ...tail].slice(0, size)
}
