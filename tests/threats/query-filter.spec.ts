import { describe, expect, it } from 'vitest'
import { queryFilter } from '../../layers/threats/utils/queryFilter'
import { botsUrl } from '../../layers/threats/utils/urls'

const BASE = 'https://api-lanius.onelitefeather.net'

describe('queryFilter', () => {
  it('returns the default before the mount call, whatever the query holds', () => {
    expect(queryFilter({ asn: '64500' }, false)).toEqual({})
  })

  it('applies a valid AS number once mounted', () => {
    expect(queryFilter({ asn: '64500' }, true)).toEqual({ asn: '64500' })
  })

  it('applies a valid uppercase country once mounted', () => {
    expect(queryFilter({ country: 'DE' }, true)).toEqual({ country: 'DE' })
  })

  it.each(['abc',
'-1',
'64500;drop',
'6450.0',
''])('ignores the AS value %j', (asn) => {
    expect(queryFilter({ asn }, true)).toEqual({})
  })

  it.each(['DEU',
'de',
'D',
'1A'])('ignores the country value %j', (country) => {
    expect(queryFilter({ country }, true)).toEqual({})
  })

  it('ignores a repeated parameter', () => {
    expect(queryFilter({ asn: ['64500', '64501'] }, true)).toEqual({})
  })

  it('produces no request parameter for an ignored value', () => {
    const filter = queryFilter({ asn: 'abc', country: 'DEU' }, true)
    const url = new URL(botsUrl(BASE, { sort: 'last_seen', ...filter }))
    expect(url.searchParams.has('asn')).toBe(false)
    expect(url.searchParams.has('country')).toBe(false)
  })
})
