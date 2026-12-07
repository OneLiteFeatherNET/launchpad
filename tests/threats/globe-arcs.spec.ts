import { describe, expect, it } from 'vitest'
import { buildGlobeArcs, GLOBE_ARC_CAP } from '../../layers/threats/utils/globeArcs'
import type { ThreatMapPoint } from '../../layers/threats/types'

/** Pure arc builder: the clock is a parameter, the target is the page's constant. */
const TARGET = { lat: 60.17, lon: 24.94 }
const NOW = Date.parse('2026-12-06T12:00:00Z')
const HOUR = 3_600_000

const point = (overrides: Partial<ThreatMapPoint> = {}): ThreatMapPoint => ({
  lat: 10.5,
  lon: 20.5,
  bots: 1,
  sessions: 1,
  lastSeen: new Date(NOW).toISOString(),
  ...overrides,
})

type Live = Array<{ lat: number, lon: number, bots: number }>
const TIME = { now: NOW, target: TARGET }
const build = (points: ThreatMapPoint[], live: Live = []) => {
  return buildGlobeArcs({ ...TIME, points, live })
}

describe('buildGlobeArcs fading', () => {
  it('draws a point seen now at full opacity', () => {
    expect(build([point()])[0]?.opacity).toBe(1)
  })

  it('draws a point seen twelve hours ago at the linear opacity between 1 and the floor', () => {
    const [arc] = build([point({ lastSeen: new Date(NOW - 12 * HOUR).toISOString() })])
    expect(arc?.opacity).toBeCloseTo(0.575, 3)
  })

  it('never draws below the floor of 0.15 for a point seen just under a day ago', () => {
    const [arc] = build([point({ lastSeen: new Date(NOW - 24 * HOUR + 1000).toISOString() })])
    expect(arc?.opacity).toBeGreaterThanOrEqual(0.15)
    expect(arc?.opacity).toBeLessThan(0.16)
  })

  it('draws no arc for a point seen 25 hours ago', () => {
    expect(build([point({ lastSeen: new Date(NOW - 25 * HOUR).toISOString() })])).toEqual([])
  })
})

describe('buildGlobeArcs weight', () => {
  it('draws a point with no bots at the minimum weight of 1', () => {
    expect(build([point({ bots: 0 })])[0]?.weight).toBe(1)
  })

  it('draws a location with five bots heavier than one with a single bot', () => {
    const [heavy, light] = build([point({ bots: 5, lat: 1.5 }), point({ bots: 1, lat: 2.5 })])
    expect(heavy!.weight).toBeGreaterThan(light!.weight)
  })
})

describe('buildGlobeArcs output', () => {
  it('gives each arc exactly the keys lat, live, lon, weight and opacity', () => {
    const [arc] = build([point()])
    expect(Object.keys(arc!).sort()).toEqual(['lat',
'live',
'lon',
'opacity',
'weight'])
  })

  it('draws no arc for a location equal to the target', () => {
    expect(build([point({ lat: TARGET.lat, lon: TARGET.lon })])).toEqual([])
  })

  it('draws an arc for each live row with coordinates', () => {
    expect(build([], [{ lat: 10.5, lon: 20.5, bots: 1 }])).toHaveLength(1)
  })

  it('marks a live arc as live and a map point as not live', () => {
    const [live] = build([], [{ lat: 10.5, lon: 20.5, bots: 1 }])
    const [fading] = build([point({ lat: 11.5 })])
    expect(live?.live).toBe(true)
    expect(fading?.live).toBe(false)
  })

  it('draws a live arc at full opacity', () => {
    expect(build([], [{ lat: 10.5, lon: 20.5, bots: 1 }])[0]?.opacity).toBe(1)
  })

  it('keeps the 200 heaviest arcs when more are due', () => {
    const points: ThreatMapPoint[] = []
    for (let index = 0; index < GLOBE_ARC_CAP + 10; index += 1) {
      points.push(point({ lat: index / 10, bots: index + 1 }))
    }
    const arcs = build(points)
    expect(arcs).toHaveLength(GLOBE_ARC_CAP)
    expect(Math.min(...arcs.map(arc => arc.weight))).toBe(11)
  })
})
