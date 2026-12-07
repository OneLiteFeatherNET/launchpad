/** The globe is drawn on a 2D canvas, or replaced by a country list when no canvas exists. */
export function globeRenderMode(input: { canvas: boolean }): 'canvas' | 'list' {
  return input.canvas ? 'canvas' : 'list'
}

/** Reduced motion stops the rotation and the arc animation; the arcs stay where they are. */
export function globeMotion(input: { reducedMotion: boolean }): {
  autoRotate: boolean
  animate: boolean
} {
  return { autoRotate: !input.reducedMotion, animate: !input.reducedMotion }
}
