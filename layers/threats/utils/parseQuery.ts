import type { BotStage } from '../types'
import { BOT_STAGES } from './contract'
import { resolveVersion } from './minecraftVersions'

// The filter query: `key:value` tokens and free text (design D11). Pure: no DOM,
// no clock. A token that is not valid is an error and never reaches a request.

/** The keys a visitor may type. `version` resolves a release name to a protocol. */
export type QueryKey = 'country' | 'asn' | 'stage' | 'protocol' | 'version' | 'brand' | 'user' | 'server'

/** The API parameter a token sets. */
export type QueryParam = 'country' | 'asn' | 'stage' | 'protocol' | 'brand' | 'username' | 'server'

const PARAMS: Readonly<Record<QueryKey, QueryParam>> = {
  country: 'country',
  asn: 'asn',
  stage: 'stage',
  protocol: 'protocol',
  version: 'protocol',
  brand: 'brand',
  user: 'username',
  server: 'server',
}

export type QueryErrorReason = 'unknownKey' | 'malformedValue' | 'unknownVersion' | 'repeatedKey' | 'unterminatedQuote'

export interface QueryToken {
  key: QueryKey
  param: QueryParam
  /** The value as sent: a country upper-cased, a version as its protocol number. */
  value: string
  /** The token as typed, quotes and escapes included. */
  raw: string
  /** Offset of the token in the query text. */
  start: number
}

export interface QueryError {
  raw: string
  start: number
  reason: QueryErrorReason
}

/** Every piece of the text in order, so the text can be rebuilt after a chip is removed. */
export interface QueryPart {
  kind: 'token' | 'text' | 'error'
  raw: string
  start: number
}

export interface ParsedQuery {
  tokens: QueryToken[]
  /** Free text, joined by single spaces. */
  q: string
  errors: QueryError[]
  parts: QueryPart[]
}

/** The API parameters a parsed query sends. A parameter without a valid token is absent. */
export type QueryParameters = Partial<Record<QueryParam | 'q', string>>

const KEY_PATTERN = /^([A-Za-z]+):/
const SPACE = /\s/

interface Read {
  value: string
  end: number
  terminated: boolean
}

/** A double-quoted value; a backslash escapes a quote or a backslash. */
function readQuoted(text: string, from: number): Read {
  let value = ''
  let i = from + 1
  while (i < text.length) {
    const ch = text[i]!
    const next = text[i + 1]
    if (ch === '\\' && (next === '"' || next === '\\')) {
      value += next
      i += 2
      continue
    }
    if (ch === '"') return { value, end: i + 1, terminated: true }
    value += ch
    i++
  }
  return { value, end: text.length, terminated: false }
}

/** A value up to the next whitespace. */
function readBare(text: string, from: number): Read {
  let end = from
  while (end < text.length && !SPACE.test(text[end]!)) end++
  return { value: text.slice(from, end), end, terminated: true }
}

function readValue(text: string, from: number): Read {
  return text[from] === '"' ? readQuoted(text, from) : readBare(text, from)
}

function isQueryKey(key: string): key is QueryKey {
  return Object.hasOwn(PARAMS, key)
}

type Normalized = { value: string } | { reason: QueryErrorReason }

/** Checks a value against its key and returns the value as it is sent. */
function normalize(key: QueryKey, value: string): Normalized {
  switch (key) {
    case 'country':
      return /^[A-Za-z]{2}$/.test(value) ? { value: value.toUpperCase() } : { reason: 'malformedValue' }
    case 'asn':
      return /^\d+$/.test(value) ? { value } : { reason: 'malformedValue' }
    case 'stage':
      return BOT_STAGES.includes(value as BotStage) ? { value } : { reason: 'malformedValue' }
    case 'protocol': {
      if (/^\d+$/.test(value)) return { value }
      const protocol = resolveVersion(value)
      return protocol === null ? { reason: 'unknownVersion' } : { value: String(protocol) }
    }
    case 'version': {
      const protocol = resolveVersion(value)
      return protocol === null ? { reason: 'unknownVersion' } : { value: String(protocol) }
    }
    case 'brand':
    case 'user':
    case 'server':
      return { value }
  }
}

/**
 * Splits the query text into tokens, free text and errors. A repeated key keeps its first token.
 */
export function parseQuery(text: string): ParsedQuery {
  const tokens: QueryToken[] = []
  const errors: QueryError[] = []
  const parts: QueryPart[] = []
  const words: string[] = []
  const used = new Set<QueryParam>()
  const fail = (raw: string, start: number, reason: QueryErrorReason) => {
    errors.push({ raw, start, reason })
    parts.push({ kind: 'error', raw, start })
  }

  let i = 0
  while (i < text.length) {
    if (SPACE.test(text[i]!)) {
      i++
      continue
    }
    const start = i
    const keyMatch = KEY_PATTERN.exec(text.slice(i))

    if (!keyMatch) {
      const read = readValue(text, i)
      const raw = text.slice(start, read.end)
      i = read.end
      if (!read.terminated) fail(raw, start, 'unterminatedQuote')
      else {
        words.push(read.value)
        parts.push({ kind: 'text', raw, start })
      }
      continue
    }

    const key = keyMatch[1]!.toLowerCase()
    const valueStart = i + keyMatch[0].length
    const hasValue = valueStart < text.length && !SPACE.test(text[valueStart]!)
    const read: Read = hasValue ? readValue(text, valueStart) : { value: '', end: valueStart, terminated: true }
    const raw = text.slice(start, read.end)
    i = read.end

    if (!read.terminated) fail(raw, start, 'unterminatedQuote')
    else if (!isQueryKey(key)) fail(raw, start, 'unknownKey')
    else if (read.value === '') fail(raw, start, 'malformedValue')
    else {
      const normalized = normalize(key, read.value)
      const param = PARAMS[key]
      if ('reason' in normalized) fail(raw, start, normalized.reason)
      else if (used.has(param)) fail(raw, start, 'repeatedKey')
      else {
        used.add(param)
        tokens.push({ key, param, value: normalized.value, raw, start })
        parts.push({ kind: 'token', raw, start })
      }
    }
  }

  return { tokens, q: words.join(' '), errors, parts }
}

/** The API parameters of a parsed query: one per valid token, and `q` for the free text. */
export function queryParameters(parsed: ParsedQuery): QueryParameters {
  const parameters: QueryParameters = { q: parsed.q }
  for (const token of parsed.tokens) parameters[token.param] = token.value
  return parameters
}
