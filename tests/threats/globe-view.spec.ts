import { describe, expect, it } from 'vitest'
import {
  autoRotateActive,
  DEFAULT_VIEW,
  dragDelta,
  KEY_ROTATE_DEG,
  keyAction,
  MAX_TILT,
  MAX_ZOOM,
  MIN_ZOOM,
  pinchZoom,
  RESUME_AFTER_MS,
  resetView,
  rotateBy,
  zoomFromWheel,
  zoomStep,
  zoomTo,
} from '../../layers/threats/utils/globeView'

const HELSINKI_LAT = 60.17

describe('globe view', () => {
  describe('dragDelta', () => {
    it('turns the rotation by the drag distance in degrees', () => {
      const delta = dragDelta(100, 0, 100)
      expect(delta.dLon).toBeCloseTo(180 / Math.PI, 10)
      expect(delta.dLat).toBeCloseTo(0, 10)
    })

    it('maps a vertical drag to latitude', () => {
      const delta = dragDelta(0, 50, 100)
      expect(delta.dLon).toBeCloseTo(0, 10)
      expect(delta.dLat).toBeCloseTo(90 / Math.PI, 10)
    })
  })

  describe('rotateBy', () => {
    it('adds the longitude offset to the view', () => {
      expect(rotateBy(DEFAULT_VIEW, 10, 0, HELSINKI_LAT).lambda).toBe(10)
    })

    it('keeps the zoom when it rotates', () => {
      expect(rotateBy({ lambda: 0, phi: 0, zoom: 3 }, 5, 0, HELSINKI_LAT).zoom).toBe(3)
    })

    it('clamps the centre latitude to the northern limit', () => {
      const view = rotateBy(DEFAULT_VIEW, 0, 1000, HELSINKI_LAT)
      expect(HELSINKI_LAT + view.phi).toBeCloseTo(MAX_TILT, 10)
    })

    it('clamps the centre latitude to the southern limit', () => {
      const view = rotateBy(DEFAULT_VIEW, 0, -1000, HELSINKI_LAT)
      expect(HELSINKI_LAT + view.phi).toBeCloseTo(-MAX_TILT, 10)
    })
  })

  describe('zoom', () => {
    it('clamps a zoom above the maximum', () => {
      expect(zoomTo(DEFAULT_VIEW, 10).zoom).toBe(MAX_ZOOM)
    })

    it('clamps a zoom below the minimum', () => {
      expect(zoomTo(DEFAULT_VIEW, 0.2).zoom).toBe(MIN_ZOOM)
    })

    it('keeps a zoom inside the range', () => {
      expect(zoomTo(DEFAULT_VIEW, 3).zoom).toBe(3)
    })

    it('zooms in by one multiplicative step', () => {
      expect(zoomStep(DEFAULT_VIEW, 1).zoom).toBeCloseTo(1.5, 10)
    })

    it('zooms out by one multiplicative step', () => {
      expect(zoomStep({ lambda: 0, phi: 0, zoom: 3 }, -1).zoom).toBeCloseTo(2, 10)
    })

    it('does not zoom in above the maximum', () => {
      expect(zoomStep({ lambda: 0, phi: 0, zoom: MAX_ZOOM }, 1).zoom).toBe(MAX_ZOOM)
    })

    it('does not zoom out below the minimum', () => {
      expect(zoomStep(DEFAULT_VIEW, -1).zoom).toBe(MIN_ZOOM)
    })

    it('ignores a plain wheel without ctrl or meta', () => {
      expect(zoomFromWheel(DEFAULT_VIEW, -100, false)).toBeNull()
    })

    it('zooms in on a wheel up with ctrl or meta', () => {
      expect(zoomFromWheel(DEFAULT_VIEW, -100, true)?.zoom).toBeCloseTo(Math.exp(1), 10)
    })

    it('zooms out on a wheel down with ctrl or meta, clamped to the minimum', () => {
      expect(zoomFromWheel(DEFAULT_VIEW, 100, true)?.zoom).toBe(MIN_ZOOM)
    })

    it('scales the zoom with the pinch distance', () => {
      expect(pinchZoom(DEFAULT_VIEW, 2, 100, 150).zoom).toBeCloseTo(3, 10)
    })

    it('clamps the pinch zoom to the maximum', () => {
      expect(pinchZoom(DEFAULT_VIEW, 2, 100, 1000).zoom).toBe(MAX_ZOOM)
    })

    it('keeps the starting zoom when the starting distance is zero', () => {
      expect(pinchZoom(DEFAULT_VIEW, 2, 0, 150).zoom).toBe(2)
    })
  })

  describe('resetView', () => {
    it('returns the default rotation at zoom 1', () => {
      expect(resetView()).toEqual({ lambda: 0, phi: 0, zoom: 1 })
    })
  })

  describe('autoRotateActive', () => {
    it('is not active before the resume delay has passed', () => {
      const input = { lastInteraction: 0, reducedMotion: false }
      expect(autoRotateActive({ ...input, now: RESUME_AFTER_MS - 1 })).toBe(false)
    })

    it('is active once the resume delay has passed', () => {
      const input = { lastInteraction: 0, reducedMotion: false }
      expect(autoRotateActive({ ...input, now: RESUME_AFTER_MS })).toBe(true)
    })

    it('is never active under reduced motion', () => {
      expect(autoRotateActive({ now: 60_000, lastInteraction: 0, reducedMotion: true })).toBe(false)
    })
  })

  describe('keyAction', () => {
    it('brings the east into view for ArrowRight and the west for ArrowLeft', () => {
      expect(keyAction('ArrowLeft')).toEqual({ kind: 'rotate', dLon: KEY_ROTATE_DEG, dLat: 0 })
      expect(keyAction('ArrowRight')).toEqual({ kind: 'rotate', dLon: -KEY_ROTATE_DEG, dLat: 0 })
    })

    it('tilts north for ArrowUp and south for ArrowDown', () => {
      expect(keyAction('ArrowUp')).toEqual({ kind: 'rotate', dLon: 0, dLat: KEY_ROTATE_DEG })
      expect(keyAction('ArrowDown')).toEqual({ kind: 'rotate', dLon: 0, dLat: -KEY_ROTATE_DEG })
    })

    it('zooms in for plus and equals', () => {
      expect(keyAction('+')).toEqual({ kind: 'zoom', direction: 1 })
      expect(keyAction('=')).toEqual({ kind: 'zoom', direction: 1 })
    })

    it('zooms out for minus', () => {
      expect(keyAction('-')).toEqual({ kind: 'zoom', direction: -1 })
    })

    it('resets the view for zero', () => {
      expect(keyAction('0')).toEqual({ kind: 'reset' })
    })

    it('maps any other key to no action', () => {
      expect(keyAction('x')).toBeNull()
    })
  })
})
