import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { collectSourceFiles, relativeToRepo, repoRoot } from '../helpers/sources'
import { blankCalls } from '../helpers/onMounted'

/**
 * Rules of the threat landscape (design D4, D5, D6, D9). Bot-supplied text
 * reaches the page only through BotText, as interpolated text. These checks
 * keep the markup and the time handling that the spec depends on from
 * drifting back.
 */

const SCOPE_DIRS = ['layers/threats', 'pages/threat-landscape']

const files = SCOPE_DIRS.flatMap(dir => collectSourceFiles([dir], ['.vue', '.ts']))

const MARKUP_SINKS = [
  /\bv-html\b/,
  /\binnerHTML\b/,
  /\bouterHTML\b/,
  /\binsertAdjacentHTML\b/,
  /\bdangerouslySetInnerHTML\b/,
]

/** Fields a bot sent or that describe a bot: none may name a link or a source. */
const BOT_FIELD_NAMES = ['usernames',
'username',
'brand',
'lastBrand',
'command',
'text',
'payloadKind',
  'payloadSource',
'serverAddress',
'protocolVersion',
'intent',
'asOrg',
'ip',
'key']
const BOT_FIELDS = new RegExp(`\\b(${BOT_FIELD_NAMES.join('|')})\\b`)

/**
 * A bound link, route or source. The only bound link built from data is the
 * detail link, built by one helper from a validated address. Static attributes
 * (a credit link to a fixed site) are not data and are not checked here.
 */
const LINK_ATTRIBUTE = /(?:^|\s)(?::|v-bind:)(href|to|src)="([^"]*)"/g
const DETAIL_HELPER = /^botDetailPath\(/
const GROUP_HELPER = /^groupShowAllPath\(/
const GROUP_LINK_FILE = join(repoRoot, 'layers/threats/utils/groupLinks.ts')
/** A filtered bot list link: only the group link helper may write one. */
const FILTERED_BOT_LIST = /threat-landscape\/bots\?/

function read(file: string): string {
  return readFileSync(file, 'utf8')
}

describe('threat layer: markup', () => {
  it('finds the threat sources', () => {
    expect(files.length).toBeGreaterThan(20)
  })

  it('contains no markup sink', () => {
    const violations: string[] = []
    for (const file of files) {
      for (const sink of MARKUP_SINKS) {
        if (sink.test(read(file))) violations.push(`${relativeToRepo(file)}: ${sink.source}`)
      }
    }
    expect(violations).toEqual([])
  })

  it('binds no bot field to a link, a route or a source', () => {
    const violations: string[] = []
    for (const file of files.filter(f => f.endsWith('.vue'))) {
      for (const [, attribute,
value] of read(file).matchAll(LINK_ATTRIBUTE)) {
        if (DETAIL_HELPER.test(value!) || GROUP_HELPER.test(value!)) continue
        if (BOT_FIELDS.test(value!)) violations.push(`${relativeToRepo(file)}: ${attribute}="${value}"`)
      }
    }
    expect(violations).toEqual([])
  })

  it('writes a filtered bot list link only in the group link helper', () => {
    const violations = files
      .filter(file => file !== GROUP_LINK_FILE)
      .filter(file => FILTERED_BOT_LIST.test(read(file)))
      .map(relativeToRepo)
    expect(violations).toEqual([])
  })

  it('builds the group link through groupShowAllPath, the one helper that takes a group key', () => {
    const helper = read(GROUP_LINK_FILE)
    expect(helper).toMatch(/export function groupShowAllPath\(/)
    expect(helper).toMatch(/\/threat-landscape\/bots`/)
  })

  it('reads no route query outside onMounted in the scope', () => {
    const violations = files.filter(file => /route\.query|\$route\.query/.test(blankCalls(read(file), 'onMounted')))
    expect(violations.map(relativeToRepo)).toEqual([])
  })
})

describe('threat layer: time handling', () => {
  it('names a time zone for every Intl.DateTimeFormat in the layer', () => {
    const violations: string[] = []
    for (const file of files.filter(f => f.startsWith(join(repoRoot, 'layers/threats')))) {
      const text = read(file)
      for (const match of text.matchAll(/new Intl\.DateTimeFormat\(([^)]*)\)/g)) {
        if (!/timeZone/.test(match[1]!)) violations.push(`${relativeToRepo(file)}: ${match[0]}`)
      }
    }
    expect(violations).toEqual([])
  })

  it('formats no date with toLocale* methods, which depend on the machine zone', () => {
    const violations = files
      .filter(file => /\.toLocale(?:Date|Time)?String\(/.test(read(file)))
      .map(relativeToRepo)
    expect(violations).toEqual([])
  })
})

describe('threat layer: index', () => {
  it('exports only composables and types from its index', () => {
    const lines = read(join(repoRoot, 'layers/threats/index.ts'))
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.startsWith('export'))
    for (const line of lines) {
      const allowed = /^export \{ use[A-Za-z]+ \} from '\.\/composables\/use[A-Za-z]+'$/.test(line)
        || /^export type \* from '\.\/types'$/.test(line)
        || /^export type \{[^}]*\} from '\.\/types'$/.test(line)
      expect(allowed, `index.ts must not export values other than composables: ${line}`).toBe(true)
    }
    expect(lines.length).toBeGreaterThan(0)
  })
})
