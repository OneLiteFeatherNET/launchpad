import type { SimulationInteractionKey, ThreatSimulationPoint } from '../types'
import { seriesPath } from './seriesPath'

/** The message key of each bot reaction. Written out in full, so the i18n check finds every key. */
export const INTERACTION_LABEL_KEYS: Record<SimulationInteractionKey, string> = {
  mention: 'threats.simulation.interactions.mention',
  whisper: 'threats.simulation.interactions.whisper',
  reply: 'threats.simulation.interactions.reply',
  plugins: 'threats.simulation.interactions.plugins',
  version: 'threats.simulation.interactions.version',
  op_command: 'threats.simulation.interactions.op_command',
}

export interface SimulationBox {
  width: number
  height: number
  /** Value at the top of the box. Defaults to the largest value of the points. */
  max?: number
}

/**
 * SVG path of the curve. Each run of samples is its own segment: a step without
 * a sample leaves a gap, so the line neither drops to zero there nor joins across
 * it. Every point keeps its place in time, gaps included.
 */
export function simulationCurve(
  points: readonly ThreatSimulationPoint[],
  box: SimulationBox,
): string {
  if (points.length === 0) return ''
  const { points: coordinates } = seriesPath(points.map(point => point.players ?? 0), box)
  let d = ''
  let joined = false
  points.forEach((point, index) => {
    if (point.players === null) {
      joined = false
      return
    }
    const coordinate = coordinates[index]!
    d += `${joined ? 'L' : 'M'}${coordinate.x} ${coordinate.y} `
    joined = true
  })
  return d.trim()
}

export interface SimulationAgeLabels {
  justNow: string
  minutes: (count: number) => string
}

const MINUTE = 60_000

/**
 * The age of the current count, in whole minutes since the document's generatedAt.
 * `now` is passed in, so the caller decides the clock. A future generatedAt (clock
 * skew) reads as just now.
 */
export function simulationAgeLabel(
  generatedAt: string,
  now: number,
  labels: SimulationAgeLabels,
): string {
  const minutes = Math.floor((now - Date.parse(generatedAt)) / MINUTE)
  if (!Number.isFinite(minutes) || minutes < 1) return labels.justNow
  return labels.minutes(minutes)
}
