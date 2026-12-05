import type { ThreatEntry } from '../types'

export interface RankBar {
  key: string
  count: number
  /** Width of the bar: the largest count is 100 percent. */
  percent: number
}

/** Bar widths for a ranking. Ties keep the order the document gave them. */
export function rankBars(entries: readonly ThreatEntry[]): RankBar[] {
  const largest = entries.reduce((max, entry) => Math.max(max, entry.count), 0)
  return entries.map(entry => ({
    key: entry.key,
    count: entry.count,
    percent: largest > 0 ? (entry.count / largest) * 100 : 0,
  }))
}
