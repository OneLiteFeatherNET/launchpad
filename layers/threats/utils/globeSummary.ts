import type { ThreatEntry, ThreatMapPoint } from '../types'
import { MAP_WINDOW_MS } from './globeArcs'

/** Countries named in the text summary and in the list fallback. */
export const SUMMARY_COUNTRIES = 3

export interface GlobeSummary {
  /** Source locations seen in the last 24 hours. */
  locations: number
  liveArcs: number
  topCountries: ThreatEntry[]
}

/** The countries with the most bots, the largest first; ties keep their order. */
export function topCountries(
  entries: ThreatEntry[],
  limit: number = SUMMARY_COUNTRIES,
): ThreatEntry[] {
  return [...entries].sort((a, b) => b.count - a.count).slice(0, limit)
}

/** The facts the globe states as text, for screen readers and the list fallback. */
export function summarizeGlobe(input: {
  now: number
  points: ThreatMapPoint[]
  liveArcs: number
  countries: ThreatEntry[]
}): GlobeSummary {
  const locations = input.points
    .filter(point => input.now - Date.parse(point.lastSeen) <= MAP_WINDOW_MS).length
  return {
    locations,
    liveArcs: input.liveArcs,
    topCountries: topCountries(input.countries),
  }
}
