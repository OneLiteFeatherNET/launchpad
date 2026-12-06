import type { RequestOutcome, ThreatMap } from '../types'

export type GlobeMapState = 'loading' | 'empty' | 'ready' | 'unavailable'

/**
 * The globe's state from the map request. No points, or a 404 (the endpoint is
 * not deployed yet), is the empty state and no error. Any other failure is the
 * unavailable state, and the rest of the overview is not affected.
 */
export function globeMapState(outcome: RequestOutcome<ThreatMap>): GlobeMapState {
  if (outcome.kind === 'pending') return 'loading'
  if (outcome.kind === 'success') return outcome.value.points.length > 0 ? 'ready' : 'empty'
  if (outcome.kind === 'failure' && outcome.reason === 'http' && outcome.status === 404) return 'empty'
  return 'unavailable'
}
