/** The globe is drawn on a canvas, or replaced by a list of countries when WebGL is missing. */
export function globeRenderMode(input: { webgl: boolean }): 'canvas' | 'list' {
  return input.webgl ? 'canvas' : 'list'
}

/** Reduced motion stops the rotation and the arc animation; the arcs stay where they are. */
export function globeMotion(input: { reducedMotion: boolean }): {
  autoRotate: boolean
  animate: boolean
} {
  return { autoRotate: !input.reducedMotion, animate: !input.reducedMotion }
}
