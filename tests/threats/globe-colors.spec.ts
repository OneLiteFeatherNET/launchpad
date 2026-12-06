import { describe, expect, it } from 'vitest'
import { GLOBE_TOKENS, globeColorSet } from '../../layers/threats/utils/globeColors'
import { schemeColors } from '../helpers/theme'

/** The canvas colours come from the theme tokens, one set per colour scheme. */
describe('globeColorSet', () => {
  it('maps the light values of the tokens to one colour set', () => {
    const colors = schemeColors()
    const light = Object.fromEntries(GLOBE_TOKENS.map(token => [token, colors.get(token)!.light]))
    expect(globeColorSet(light)).toMatchObject({ arc: expect.stringMatching(/^#[0-9a-f]{6}$/) })
  })

  it('gives a different colour set for the dark values', () => {
    const colors = schemeColors()
    const light = Object.fromEntries(GLOBE_TOKENS.map(token => [token, colors.get(token)!.light]))
    const dark = Object.fromEntries(GLOBE_TOKENS.map(token => [token, colors.get(token)!.dark]))
    expect(globeColorSet(dark)).not.toEqual(globeColorSet(light))
  })

  it('defines every globe token in the theme for both schemes', () => {
    const colors = schemeColors()
    for (const token of GLOBE_TOKENS) {
      expect(colors.has(token), `${token} is missing from the theme`).toBe(true)
    }
  })
})
