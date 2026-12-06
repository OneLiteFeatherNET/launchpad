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

/**
 * A colour with an alpha channel, from `#rrggbb` or `rgb(r, g, b)`.
 * Other input is returned unchanged.
 */
export function withAlpha(color: string, alpha: number): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)
  if (hex?.[1]) {
    const value = Number.parseInt(hex[1], 16)
    return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(color)
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`
  return color
}
