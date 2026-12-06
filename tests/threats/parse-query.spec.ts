import { describe, expect, it } from 'vitest'
import { parseQuery, queryParameters } from '../../layers/threats/utils/parseQuery'

describe('parseQuery: tokens and free text', () => {
  it('reads key:value tokens and sends the rest as free text', () => {
    const parsed = parseQuery('country:NL asn:33915 stage:payload 83.82.')
    expect(parsed.tokens.map(token => token.raw)).toEqual(['country:NL',
'asn:33915',
'stage:payload'])
    expect(parsed.q).toBe('83.82.')
    expect(parsed.errors).toEqual([])
  })

  it('keeps the space inside a quoted value', () => {
    const parsed = parseQuery('server:"a b"')
    expect(parsed.tokens).toHaveLength(1)
    expect(parsed.tokens[0]!.value).toBe('a b')
  })

  it('lets a backslash escape a quote inside a quoted value', () => {
    const parsed = parseQuery('server:"a \\"b\\""')
    expect(parsed.tokens[0]!.value).toBe('a "b"')
  })

  it('returns an empty query for an empty text', () => {
    expect(parseQuery('')).toEqual({ tokens: [], q: '', errors: [], parts: [] })
  })
})

describe('parseQuery: invalid input', () => {
  it.each([
    ['colour:red',
'colour:red',
'unknownKey'],
    ['country:NLD',
'country:NLD',
'malformedValue'],
    ['asn:abc',
'asn:abc',
'malformedValue'],
    ['stage:boom',
'stage:boom',
'malformedValue'],
    ['version:9.9',
'version:9.9',
'unknownVersion'],
  ])('reports %s as an error and keeps it out of the tokens', (text, raw, reason) => {
    const parsed = parseQuery(text)
    expect(parsed.tokens).toEqual([])
    expect(parsed.errors).toHaveLength(1)
    expect(parsed.errors[0]).toMatchObject({ raw, start: 0, reason })
  })

  it('reports a repeated key at its position and keeps the first token', () => {
    const parsed = parseQuery('country:NL country:DE')
    expect(parsed.tokens.map(token => token.raw)).toEqual(['country:NL'])
    expect(parsed.errors).toEqual([expect.objectContaining({ raw: 'country:DE', start: 11, reason: 'repeatedKey' })])
  })

  it('reports an unterminated quote as an error', () => {
    const parsed = parseQuery('server:"a b')
    expect(parsed.tokens).toEqual([])
    expect(parsed.errors[0]).toMatchObject({ reason: 'unterminatedQuote', start: 0 })
  })
})

describe('queryParameters: token to API parameter', () => {
  it('maps every key to its API parameter', () => {
    const parsed = parseQuery('country:nl asn:33915 stage:payload protocol:47 brand:vanilla user:alex server:mc.example')
    expect(queryParameters(parsed)).toEqual({
      country: 'NL',
      asn: '33915',
      stage: 'payload',
      protocol: '47',
      brand: 'vanilla',
      username: 'alex',
      server: 'mc.example',
      q: '',
    })
  })

  it('maps version to the protocol parameter with the protocol number', () => {
    expect(queryParameters(parseQuery('version:1.8')).protocol).toBe('47')
  })

  it('sends no parameter for a token that is an error', () => {
    expect(queryParameters(parseQuery('colour:red')).country).toBeUndefined()
  })
})
