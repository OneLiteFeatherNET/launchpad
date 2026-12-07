import { describe, expect, it } from 'vitest'
import { threatMapUrl } from '../../layers/threats/utils/urls'

describe('threatMapUrl', () => {
  it('builds the 24-hour map URL on the API base', () => {
    expect(threatMapUrl('https://api.example.net')).toBe('https://api.example.net/v1/map?range=24h')
  })

  it('removes trailing slashes of the base and appends nothing else', () => {
    expect(threatMapUrl('https://api.example.net///')).toBe('https://api.example.net/v1/map?range=24h')
  })
})
