import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { collectSourceFiles, repoRoot } from '../helpers/sources'

/**
 * The threat pages and their layer ask for `threats.*` keys literally. Every
 * such key must exist in both locales, or a German page quietly ships an
 * English fallback or the bare key. The groups, query and live copy is checked
 * by name, because those are the strings the groups page and the live
 * indicator depend on.
 */

const LOCALES = ['de', 'en'] as const
const THREAT_SOURCES = [
  'pages/threat-landscape', 'layers/threats',
]

type Messages = Record<string, unknown>

function locale(code: string): Messages {
  return JSON.parse(readFileSync(join(repoRoot, `i18n/locales/${code}.json`), 'utf8')) as Messages
}

/** Leaf keys with dotted paths, e.g. `threats.groups.unknown`. */
function flatten(messages: Messages, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = `${prefix}${key}`
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? flatten(value as Messages, `${path}.`)
      : [path]
  })
}

function lookup(messages: Messages, path: string): unknown {
  return path.split('.').reduce<unknown>(
    (node, part) => (node !== null && typeof node === 'object' ? (node as Messages)[part] : undefined),
    messages,
  )
}

/** Literal `threats.*` keys named in the threat pages and layer source. */
function keysUsedByThreatPages(): string[] {
  const files = THREAT_SOURCES.flatMap((dir) => collectSourceFiles([dir], ['.vue', '.ts']))
  const keys = new Set<string>()
  for (const file of files) {
    for (const [, key] of readFileSync(file, 'utf8').matchAll(/['"`](threats\.[a-zA-Z0-9_.]+)['"`]/g)) {
      keys.add(key!)
    }
  }
  return [...keys]
}

const DE = locale('de')
const EN = locale('en')

describe('threat page message keys', () => {
  it('reads the threat sources and the locale files', () => {
    // Without these, an empty scan would pass every assertion below.
    expect(keysUsedByThreatPages().length).toBeGreaterThan(50)
    expect(flatten(DE).filter((key) => key.startsWith('threats.')).length).toBeGreaterThan(50)
  })

  it.each(LOCALES)('defines every key the threat pages use in %s', (code) => {
    const messages = code === 'de' ? DE : EN
    const missing = keysUsedByThreatPages().filter((key) => lookup(messages, key) === undefined)
    expect(missing).toEqual([])
  })

  it('defines the same threats keys in both locales', () => {
    const inDe = flatten(DE).filter((key) => key.startsWith('threats.')).sort()
    const inEn = flatten(EN).filter((key) => key.startsWith('threats.')).sort()
    expect(inEn).toEqual(inDe)
  })

  it('labels an unknown group with "unbekannt" in German', () => {
    expect(lookup(DE, 'threats.groups.unknown')).toBe('unbekannt')
  })

  it('labels an unknown group with "unknown" in English', () => {
    expect(lookup(EN, 'threats.groups.unknown')).toBe('unknown')
  })

  it.each(['threats.groups.',
'threats.query.',
'threats.live.'])('gives every %s key a non-empty value in both locales', (prefix) => {
    for (const messages of [DE, EN]) {
      const keys = flatten(messages).filter((key) => key.startsWith(prefix))
      expect(keys.length).toBeGreaterThan(0)
      for (const key of keys) {
        expect(String(lookup(messages, key)).trim(), key).not.toBe('')
      }
    }
  })
})
