import { describe, expect, it } from 'vitest'
import { botsUrl, groupBotsUrl, groupsUrl } from '../../layers/threats/utils/urls'

const BASE = 'https://api-lanius.onelitefeather.net'

describe('groupsUrl', () => {
  it('carries only the grouping, the sort and the limit of fifty', () => {
    expect(groupsUrl(BASE, { by: 'asn', sort: 'bots' })).toBe(`${BASE}/v1/groups?by=asn&sort=bots&limit=50`)
  })

  it('builds the country grouping with its own sort', () => {
    expect(groupsUrl(BASE, { by: 'country', sort: 'sessions' })).toBe(`${BASE}/v1/groups?by=country&sort=sessions&limit=50`)
  })

  it('builds no request for a grouping the contract does not name', () => {
    expect(groupsUrl(BASE, { by: 'ip' as 'asn', sort: 'bots' })).toBeNull()
  })

  it('builds no request for a sort the contract does not name', () => {
    expect(groupsUrl(BASE, { by: 'asn', sort: 'name' as 'bots' })).toBeNull()
  })
})

describe('groupBotsUrl', () => {
  it('filters the bot list by the AS number with a limit of twenty', () => {
    const url = new URL(groupBotsUrl(BASE, 'asn', '64496') ?? '')
    expect(url.searchParams.get('asn')).toBe('64496')
    expect(url.searchParams.get('limit')).toBe('20')
    expect(url.searchParams.has('country')).toBe(false)
  })

  it('filters the bot list by the country code with a limit of twenty', () => {
    const url = new URL(groupBotsUrl(BASE, 'country', 'DE') ?? '')
    expect(url.searchParams.get('country')).toBe('DE')
    expect(url.searchParams.get('limit')).toBe('20')
    expect(url.searchParams.has('asn')).toBe(false)
  })

  it('builds no request for the unknown group, in either grouping', () => {
    expect(groupBotsUrl(BASE, 'asn', 'unknown')).toBeNull()
    expect(groupBotsUrl(BASE, 'country', 'unknown')).toBeNull()
  })

  it.each(['AS64496', '64496 OR 1=1', '-1', ''])('builds no request for the AS key %j', (key) => {
    expect(groupBotsUrl(BASE, 'asn', key)).toBeNull()
  })

  it.each(['DEU', 'D', '1A', ''])('builds no request for the country key %j', (key) => {
    expect(groupBotsUrl(BASE, 'country', key)).toBeNull()
  })
})

describe('botsUrl with an asn filter', () => {
  it('sends the asn when it is digits only', () => {
    const url = new URL(botsUrl(BASE, { sort: 'last_seen', asn: '64496' }))
    expect(url.searchParams.get('asn')).toBe('64496')
  })

  it.each(['abc', '-1', '64496;drop', '6449.6'])('does not send the asn %j', (asn) => {
    const url = new URL(botsUrl(BASE, { sort: 'last_seen', asn }))
    expect(url.searchParams.has('asn')).toBe(false)
  })
})
