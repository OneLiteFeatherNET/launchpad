import type { ThreatMapPoint } from '../types'

/** At most this many arcs at a time; beyond it the lightest are dropped. */
export const GLOBE_ARC_CAP = 200
/** The opacity of a point last seen a day ago. The fade is linear from 1 to this value. */
export const FLOOR_OPACITY = 0.15
/** A map point older than this draws no arc. */
export const MAP_WINDOW_MS = 24 * 60 * 60 * 1000

export interface GlobeTarget {
  lat: number
  lon: number
}

/** A live row with coordinates: one bot, seen now. */
export interface GlobeLocation {
  lat: number
  lon: number
  bots: number
}

/**
 * One arc of the globe. It carries a location and a weight, never an address.
 * A live arc has a travelling head while it is on the globe; a 24-hour arc is drawn whole.
 */
export interface GlobeArc {
  lat: number
  lon: number
  weight: number
  opacity: number
  live: boolean
}

const SAME_PLACE = 1e-9

function samePlace(a: { lat: number, lon: number }, b: GlobeTarget): boolean {
  return Math.abs(a.lat - b.lat) < SAME_PLACE && Math.abs(a.lon - b.lon) < SAME_PLACE
}

/** Opacity of a point seen `age` milliseconds ago: linear from 1 now to the floor after a day. */
function fadedOpacity(age: number): number {
  const share = Math.min(1, Math.max(0, age) / MAP_WINDOW_MS)
  return 1 - (1 - FLOOR_OPACITY) * share
}

/**
 * The arcs due at `now`, from the live rows and the 24-hour map points. Pure:
 * the clock and the target are parameters. A location equal to the target draws
 * nothing; the result is the heaviest GLOBE_ARC_CAP arcs, heaviest first.
 */
export function buildGlobeArcs(input: {
  now: number
  target: GlobeTarget
  points: ThreatMapPoint[]
  live: GlobeLocation[]
}): GlobeArc[] {
  const arcs: GlobeArc[] = []
  for (const row of input.live) {
    if (samePlace(row, input.target)) continue
    arcs.push({ lat: row.lat, lon: row.lon, weight: Math.max(1, row.bots), opacity: 1, live: true })
  }
  for (const point of input.points) {
    const age = input.now - Date.parse(point.lastSeen)
    if (!(age <= MAP_WINDOW_MS)) continue
    if (samePlace(point, input.target)) continue
    arcs.push({
      lat: point.lat,
      lon: point.lon,
      weight: Math.max(1, point.bots),
      opacity: fadedOpacity(age),
      live: false,
    })
  }
  return arcs
    .sort((a, b) => b.weight - a.weight)
    .slice(0, GLOBE_ARC_CAP)
}
