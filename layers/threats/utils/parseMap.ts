import type { ThreatMap, ThreatMapPoint } from '../types'
import { hasExactKeys, isCount, isPlain, isTimestamp } from './contract'

/** The map contract: at most this many points per document. */
export const MAX_MAP_POINTS = 500

const MAP_KEYS = ['generatedAt',
'range',
'points']
const POINT_KEYS = ['lat',
'lon',
'bots',
'sessions',
'lastSeen']

function isCoordinate(value: unknown, limit: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit
}

function parsePoint(value: unknown): ThreatMapPoint | null {
  if (!isPlain(value) || !hasExactKeys(value, POINT_KEYS)) return null
  if (!isCoordinate(value.lat, 90) || !isCoordinate(value.lon, 180)) return null
  if (!isCount(value.bots) || !isCount(value.sessions) || !isTimestamp(value.lastSeen)) return null
  return {
    lat: value.lat,
    lon: value.lon,
    bots: value.bots,
    sessions: value.sessions,
    lastSeen: value.lastSeen,
  }
}

/** Accepts a GET /v1/map?range=24h document; null when any part is off the contract. */
export function parseThreatMap(value: unknown): ThreatMap | null {
  if (!isPlain(value) || !hasExactKeys(value, MAP_KEYS)) return null
  if (!isTimestamp(value.generatedAt) || value.range !== '24h') return null
  if (!Array.isArray(value.points) || value.points.length > MAX_MAP_POINTS) return null
  const points: ThreatMapPoint[] = []
  for (const element of value.points) {
    const point = parsePoint(element)
    if (point === null) return null
    points.push(point)
  }
  return { generatedAt: value.generatedAt, range: '24h', points }
}
