import { describe, expect, it } from 'vitest'
import { FEED_SIZE, activityStreamUrl, activityUrl, botDetailPath, botUrl, botsUrl, statsUrl } from '../../layers/threats/utils/urls'

const BASE = 'https://api-lanius.onelitefeather.net'

describe('statsUrl', () => {
  it('builds the statistics URL from the base and the range only', () => {
    expect(statsUrl(BASE, '24h')).toBe(`${BASE}/v1/stats?range=24h`)
  })

  it('removes a trailing slash from the configured base', () => {
    expect(statsUrl(`${BASE}/`, '7d')).toBe(`${BASE}/v1/stats?range=7d`)
  })

  it('returns null for a range the contract does not name', () => {
    expect(statsUrl(BASE, '90d' as '7d')).toBeNull()
  })
})

describe('botsUrl', () => {
  it('sends only the page size and the default sort when nothing else is chosen', () => {
    expect(botsUrl(BASE, { sort: 'last_seen' })).toBe(`${BASE}/v1/bots?sort=last_seen&limit=50`)
  })

  it('sends the stage, the country, the search term and the cursor when given', () => {
    const url = new URL(botsUrl(BASE, { sort: 'sessions', stage: 'payload', country: 'de', q: ' alex ', cursor: 'abc' }))
    expect(url.searchParams.get('sort')).toBe('sessions')
    expect(url.searchParams.get('stage')).toBe('payload')
    expect(url.searchParams.get('country')).toBe('DE')
    expect(url.searchParams.get('q')).toBe('alex')
    expect(url.searchParams.get('cursor')).toBe('abc')
  })

  it('does not send a sort the contract does not know', () => {
    const url = new URL(botsUrl(BASE, { sort: 'name' as 'last_seen' }))
    expect(url.searchParams.has('sort')).toBe(false)
  })

  it('does not send a stage the contract does not know', () => {
    const url = new URL(botsUrl(BASE, { sort: 'last_seen', stage: 'exploit' as 'ping' }))
    expect(url.searchParams.has('stage')).toBe(false)
  })

  it('does not send a country that is not two letters', () => {
    const url = new URL(botsUrl(BASE, { sort: 'last_seen', country: 'Germany' }))
    expect(url.searchParams.has('country')).toBe(false)
  })

  it('does not send a search term longer than 64 characters', () => {
    const url = new URL(botsUrl(BASE, { sort: 'last_seen', q: 'x'.repeat(65) }))
    expect(url.searchParams.has('q')).toBe(false)
  })
})

describe('botUrl', () => {
  it('builds the detail URL for an IPv4 address', () => {
    expect(botUrl(BASE, '203.0.113.7')).toBe(`${BASE}/v1/bots/203.0.113.7`)
  })

  it('percent-encodes an IPv6 address', () => {
    expect(botUrl(BASE, '2001:db8::44')).toBe(`${BASE}/v1/bots/2001%3Adb8%3A%3A44`)
  })

  it('rejects a segment that is not an IP address before any request', () => {
    expect(botUrl(BASE, '../../admin')).toBeNull()
    expect(botUrl(BASE, 'not-an-ip')).toBeNull()
  })
})

describe('activityUrl', () => {
  it('asks for the newest 50 sessions by default', () => {
    expect(activityUrl(BASE)).toBe(`${BASE}/v1/activity?limit=50`)
  })

  it('asks for the ten newest sessions for the overview feed', () => {
    expect(FEED_SIZE).toBe(10)
    expect(activityUrl(BASE, FEED_SIZE)).toBe(`${BASE}/v1/activity?limit=10`)
  })
})

describe('botDetailPath', () => {
  it('builds the page path in the given locale', () => {
    expect(botDetailPath('en', '203.0.113.7')).toBe('/en/threat-landscape/bots/203.0.113.7')
  })

  it('encodes an IPv6 address in the page path', () => {
    expect(botDetailPath('de', '2001:db8::44')).toBe('/de/threat-landscape/bots/2001%3Adb8%3A%3A44')
  })

  it('returns null for a value that is not an address', () => {
    expect(botDetailPath('en', '<img src=x>')).toBeNull()
  })
})

describe('activityStreamUrl', () => {
  it('builds the stream URL from the base, without any filter', () => {
    expect(activityStreamUrl(BASE)).toBe(`${BASE}/v1/activity/stream`)
  })

  it('removes a trailing slash from the configured base', () => {
    expect(activityStreamUrl(`${BASE}/`)).toBe(`${BASE}/v1/activity/stream`)
  })
})
