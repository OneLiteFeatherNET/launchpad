import { describe, expect, it } from 'vitest'
import { simulationCurve } from '../../layers/threats/utils/simulation'
import type { ThreatSimulationPoint } from '../../layers/threats/types'

const box = { width: 300, height: 100 }

const point = (players: number | null, index: number): ThreatSimulationPoint => ({
  t: `2026-11-28T${String(index * 6).padStart(2, '0')}:00:00Z`,
  players,
})

/** The x and y of every L command, in order. */
function lineTargets(d: string) {
  return [...d.matchAll(/L([\d.]+) ([\d.]+)/g)]
    .map(match => ({ x: Number(match[1]), y: Number(match[2]) }))
}

describe('simulationCurve', () => {
  it('draws no curve for an empty list of points', () => {
    expect(simulationCurve([], box)).toBe('')
  })

  it('draws one continuous line for points without a gap', () => {
    const d = simulationCurve([point(10, 0),
point(20, 1),
point(30, 2)], box)
    expect(d.match(/M/g)).toHaveLength(1)
    expect(lineTargets(d).map(target => target.x)).toEqual([150, 300])
  })

  it('splits the line at a null point into two segments', () => {
    const points = [point(52, 0),
point(55, 1),
point(null, 2),
point(60, 3),
point(61, 4)]
    const d = simulationCurve(points, box)
    expect(d.match(/M/g)).toHaveLength(2)
    // Segment one joins points 0 and 1; segment two joins points 3 and 4. Nothing crosses the gap.
    expect(lineTargets(d).map(target => target.x)).toEqual([75, 300])
  })

  it('never draws a point at zero for a sample that is present', () => {
    const points = [point(52, 0),
point(null, 1),
point(60, 2)]
    const d = simulationCurve(points, box)
    const ys = [...d.matchAll(/[ML][\d.]+ ([\d.]+)/g)].map(match => Number(match[1]))
    expect(ys.length).toBeGreaterThan(0)
    expect(ys).not.toContain(box.height)
  })

  it('scales the largest value to the top of the box', () => {
    const d = simulationCurve([point(10, 0), point(40, 1)], box)
    expect(lineTargets(d)[0]?.y).toBe(0)
  })
})
