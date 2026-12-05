import { describe, expect, it } from 'vitest'
import { seriesPath } from '../../layers/threats/utils/seriesPath'

const box = { width: 300, height: 100 }

describe('seriesPath', () => {
  it('places one point for each value with increasing x', () => {
    const { points } = seriesPath([1,
5,
3,
8], box)
    expect(points).toHaveLength(4)
    for (let i = 1; i < points.length; i += 1) {
      expect(points[i]!.x).toBeGreaterThan(points[i - 1]!.x)
    }
  })

  it('maps the maximum to the top of the area', () => {
    const { points } = seriesPath([2,
10,
4], box)
    expect(points[1]!.y).toBe(0)
  })

  it('maps zero to the bottom of the area', () => {
    const { points } = seriesPath([0, 10], box)
    expect(points[0]!.y).toBe(box.height)
  })

  it('draws an all-zero series as a flat line at the bottom without dividing by zero', () => {
    const { points, d } = seriesPath([0,
0,
0], box)
    expect(points.every(point => point.y === box.height)).toBe(true)
    expect(d).not.toContain('NaN')
    expect(d).not.toContain('Infinity')
  })

  it('draws a single point as a valid path', () => {
    const { d } = seriesPath([7], box)
    expect(d).toMatch(/^M-?\d+(\.\d+)? -?\d+(\.\d+)?$/)
  })

  it('returns an empty path for an empty series', () => {
    expect(seriesPath([], box)).toEqual({ d: '', points: [] })
  })

  it('scales against a shared maximum when one is given', () => {
    const { points } = seriesPath([5], { ...box, max: 10 })
    expect(points[0]!.y).toBe(50)
  })
})
