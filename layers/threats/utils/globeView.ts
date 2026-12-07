/**
 * The visitor's view of the globe, as offsets from the default view. Pure
 * functions only: no DOM, no clock. The caller passes `now` in.
 *
 * `lambda` is added to the base rotation (longitude), `phi` to the base tilt
 * (latitude), so a zero view centres the target. `zoom` multiplies the
 * projection scale.
 */
export interface GlobeView {
  lambda: number
  phi: number
  zoom: number
}

export const DEFAULT_VIEW: GlobeView = { lambda: 0, phi: 0, zoom: 1 }
export const MIN_ZOOM = 1
export const MAX_ZOOM = 6
/** Each zoom button press or zoom key multiplies the zoom by this factor. */
export const ZOOM_STEP = 1.5
/** Degrees one arrow key press turns the globe. */
export const KEY_ROTATE_DEG = 10
/** Auto-rotation resumes this long after the last interaction. */
export const RESUME_AFTER_MS = 4000
/** The centre of the view never goes further north or south than this. */
export const MAX_TILT = 80

/** Share of the canvas radius the sphere fills; the rest is a margin. */
const SPHERE_FILL = 0.92
/** Wheel sensitivity: zoom factor per unit of deltaY. */
const WHEEL_ZOOM_RATE = 0.01

export type KeyAction
  = | { kind: 'rotate', dLon: number, dLat: number }
    | { kind: 'zoom', direction: 1 | -1 }
    | { kind: 'reset' }

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Degrees turned by a drag of `dxPx`, `dyPx` pixels on a sphere `scalePx` pixels in radius. */
export function dragDelta(
  dxPx: number,
  dyPx: number,
  scalePx: number,
): { dLon: number, dLat: number } {
  const degreesPerPixel = 180 / (Math.PI * scalePx)
  return { dLon: dxPx * degreesPerPixel, dLat: dyPx * degreesPerPixel }
}

/**
 * Turns the view by the given degrees. The centre's absolute latitude
 * (`targetLat + phi`) stays within ±MAX_TILT, so the view never flips over a pole.
 */
export function rotateBy(
  view: GlobeView,
  dLon: number,
  dLat: number,
  targetLat: number,
): GlobeView {
  const phi = clamp(view.phi + dLat, -MAX_TILT - targetLat, MAX_TILT - targetLat)
  return { lambda: view.lambda + dLon, phi, zoom: view.zoom }
}

export function zoomTo(view: GlobeView, zoom: number): GlobeView {
  return { ...view, zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM) }
}

/** One zoom step in (1) or out (-1), multiplicative and clamped. */
export function zoomStep(view: GlobeView, direction: 1 | -1): GlobeView {
  return zoomTo(view, view.zoom * ZOOM_STEP ** direction)
}

/**
 * The zoom for a wheel event. Returns null without ctrl or meta, so the caller
 * leaves the event alone and the page scrolls.
 */
export function zoomFromWheel(
  view: GlobeView,
  deltaY: number,
  ctrlOrMeta: boolean,
): GlobeView | null {
  if (!ctrlOrMeta) return null
  return zoomTo(view, view.zoom * Math.exp(-deltaY * WHEEL_ZOOM_RATE))
}

/** The zoom at the start of a pinch, scaled by how far the fingers have moved apart. */
export function pinchZoom(
  view: GlobeView,
  startZoom: number,
  startDistance: number,
  distance: number,
): GlobeView {
  if (startDistance <= 0) return zoomTo(view, startZoom)
  return zoomTo(view, startZoom * (distance / startDistance))
}

export function resetView(): GlobeView {
  return { ...DEFAULT_VIEW }
}

export interface RotationClock {
  now: number
  lastInteraction: number
  reducedMotion: boolean
}

/**
 * Whether the globe turns on its own at `now`: never under reduced motion,
 * otherwise once RESUME_AFTER_MS have passed since the last interaction.
 */
export function autoRotateActive(input: RotationClock): boolean {
  if (input.reducedMotion) return false
  return input.now - input.lastInteraction >= RESUME_AFTER_MS
}

/** What a key does while the globe has focus, or null for keys the globe ignores. */
export function keyAction(key: string): KeyAction | null {
  switch (key) {
    // Like a map: ArrowRight brings the east into view, so the surface moves left.
    case 'ArrowLeft': return { kind: 'rotate', dLon: KEY_ROTATE_DEG, dLat: 0 }
    case 'ArrowRight': return { kind: 'rotate', dLon: -KEY_ROTATE_DEG, dLat: 0 }
    case 'ArrowUp': return { kind: 'rotate', dLon: 0, dLat: KEY_ROTATE_DEG }
    case 'ArrowDown': return { kind: 'rotate', dLon: 0, dLat: -KEY_ROTATE_DEG }
    case '+':
    case '=': return { kind: 'zoom', direction: 1 }
    case '-': return { kind: 'zoom', direction: -1 }
    case '0': return { kind: 'reset' }
    default: return null
  }
}

/** The projection scale in pixels for the zoomed view: the sphere radius times the zoom. */
export function sphereRadius(width: number, height: number, zoom: number): number {
  return Math.min(width, height) / 2 * SPHERE_FILL * zoom
}
