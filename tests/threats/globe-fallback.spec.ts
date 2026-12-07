import { describe, expect, it } from 'vitest'
import { globeMotion, globeRenderMode } from '../../layers/threats/utils/globeFallback'

describe('globeRenderMode', () => {
  it('renders the canvas when a 2D canvas works', () => {
    expect(globeRenderMode({ canvas: true })).toBe('canvas')
  })

  it('renders the list when no canvas is available', () => {
    expect(globeRenderMode({ canvas: false })).toBe('list')
  })
})

describe('globeMotion', () => {
  it('stops rotation and animation under reduced motion', () => {
    expect(globeMotion({ reducedMotion: true })).toEqual({ autoRotate: false, animate: false })
  })

  it('rotates and animates without reduced motion', () => {
    expect(globeMotion({ reducedMotion: false })).toEqual({ autoRotate: true, animate: true })
  })
})
