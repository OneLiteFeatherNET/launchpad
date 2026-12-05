export interface SeriesBox {
  width: number
  height: number
  /** Value at the top of the box. Defaults to the largest value of the series. */
  max?: number
}

export interface SeriesPoint {
  x: number
  y: number
}

const round = (value: number) => Math.round(value * 100) / 100

/**
 * SVG path for a series, from the left edge to the right edge. The largest
 * value touches the top, zero the bottom. An all-zero series is a flat line.
 */
export function seriesPath(
  values: readonly number[],
  box: SeriesBox,
): { d: string, points: SeriesPoint[] } {
  if (values.length === 0) return { d: '', points: [] }
  const top = box.max ?? Math.max(0, ...values)
  const scale = top > 0 ? top : 1
  const last = values.length - 1
  const points = values.map((value, index) => ({
    x: round(last === 0 ? 0 : (index * box.width) / last),
    y: round(box.height - (Math.max(0, value) / scale) * box.height),
  }))
  const d = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`)
    .join(' ')
  return { d, points }
}
