import { describe, expect, it } from 'vitest'
import { rankBars } from '../../layers/threats/utils/rankBars'

describe('rankBars', () => {
  it('makes the largest count 100 percent and the others relative to it', () => {
    const bars = rankBars([{ key: 'a', count: 50 },
{ key: 'b', count: 25 },
{ key: 'c', count: 0 }])
    expect(bars.map(bar => bar.percent)).toEqual([100,
50,
0])
  })

  it('returns an empty list for an empty ranking', () => {
    expect(rankBars([])).toEqual([])
  })

  it('gives zero percent for all-zero counts, never NaN', () => {
    const bars = rankBars([{ key: 'a', count: 0 }, { key: 'b', count: 0 }])
    expect(bars.map(bar => bar.percent)).toEqual([0, 0])
    expect(bars.some(bar => Number.isNaN(bar.percent))).toBe(false)
  })

  it('keeps the order of tied counts from the document', () => {
    const bars = rankBars([{ key: 'first', count: 4 },
{ key: 'second', count: 4 },
{ key: 'third', count: 1 }])
    expect(bars.map(bar => bar.key)).toEqual(['first',
'second',
'third'])
  })
})
