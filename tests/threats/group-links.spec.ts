import { describe, expect, it } from 'vitest'
import { groupShowAllPath } from '../../layers/threats/utils/groupLinks'

describe('groupShowAllPath', () => {
  it('links an AS group to the bot list filtered by its AS number on the English page', () => {
    expect(groupShowAllPath('en', 'asn', '64500')).toBe('/en/threat-landscape/bots?asn=64500')
  })

  it('links a country group to the bot list filtered by its country on the German page', () => {
    expect(groupShowAllPath('de', 'country', 'DE')).toBe('/de/threat-landscape/bots?country=DE')
  })

  it('links the unknown group to the unfiltered bot list', () => {
    expect(groupShowAllPath('en', 'asn', 'unknown')).toBe('/en/threat-landscape/bots')
    expect(groupShowAllPath('de', 'country', 'unknown')).toBe('/de/threat-landscape/bots')
  })

  it.each(['64500 OR 1=1',
'AS64500',
'-1',
''])('links an AS key %j to the unfiltered list', (key) => {
    expect(groupShowAllPath('en', 'asn', key)).toBe('/en/threat-landscape/bots')
  })

  it.each(['de',
'DEU',
'D',
'1A'])('links a country key %j to the unfiltered list', (key) => {
    expect(groupShowAllPath('de', 'country', key)).toBe('/de/threat-landscape/bots')
  })
})
