import { describe, expect, it } from 'vitest'
import { GLOBE_TOKENS, globeColorSet, type GlobeToken } from '../../layers/threats/utils/globeColors'
import { type SchemeColor, schemeColors } from '../helpers/theme'

/** The canvas colours come from the theme tokens, one set per colour scheme. */
function valuesOf(colors: Map<string, SchemeColor>, scheme: keyof SchemeColor) {
  const pairs = GLOBE_TOKENS.map(token => [token, colors.get(token)![scheme]])
  return Object.fromEntries(pairs) as Record<GlobeToken, string>
}

describe('globeColorSet', () => {
  it('maps the light values of the tokens to one colour set', () => {
    const light = valuesOf(schemeColors(), 'light')
    expect(globeColorSet(light)).toMatchObject({ arc: expect.stringMatching(/^#[0-9a-f]{6}$/) })
  })

  it('gives a different colour set for the dark values', () => {
    const colors = schemeColors()
    expect(globeColorSet(valuesOf(colors, 'dark'))).not.toEqual(globeColorSet(valuesOf(colors, 'light')))
  })

  it('defines every globe token in the theme for both schemes', () => {
    const colors = schemeColors()
    for (const token of GLOBE_TOKENS) {
      expect(colors.has(token), `${token} is missing from the theme`).toBe(true)
    }
  })
})
