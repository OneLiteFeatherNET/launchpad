/** The theme tokens the globe reads; the names are those of `--color-<name>` in the theme. */
export const GLOBE_TOKENS = ['primary',
'on-surface-variant',
'surface'] as const

export type GlobeToken = (typeof GLOBE_TOKENS)[number]

export interface GlobeColorSet {
  /** The arcs. */
  arc: string
  /** The sphere. */
  globe: string
  /** The graticule lines. */
  grid: string
}

/**
 * The canvas colours from the resolved token values of one colour scheme. The
 * values come from the computed style at run time, so the globe holds no colour
 * literal of its own.
 */
export function globeColorSet(values: Record<GlobeToken, string>): GlobeColorSet {
  return {
    arc: values.primary,
    globe: values.surface,
    grid: values['on-surface-variant'],
  }
}
