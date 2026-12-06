import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * A Minecraft protocol number is shown only through protocolLabel (design D10),
 * which adds the release name, the status-ping label and "Protokoll N" for a
 * number the table does not hold. A raw number on a page would show the
 * opaque value the table exists to replace.
 *
 * The check reads the template of each page and component that shows a
 * protocol version. A mustache or an attribute binding that names a raw
 * protocol field (`protocol`, `protocolVersion`, `protocolVersions`) must go
 * through protocolLabel, and a mustache must not hold a known protocol number
 * as a bare literal. String literals are ignored, so a comparison such as
 * `by === 'protocol'` is not a raw field.
 */

const GUARDED = [
  'pages/threat-landscape/index.vue',
  'pages/threat-landscape/bots/[ip].vue',
  'layers/threats/components/ThreatFacets.vue',
]

/** Files that hold the label mapping: each must call protocolLabel. */
const LABEL_SOURCES = [
  'pages/threat-landscape/index.vue',
  'pages/threat-landscape/bots/[ip].vue',
  'layers/threats/utils/facets.ts',
]

const RAW_PROTOCOL = /\bprotocol(Version|Versions)?\b/
const KNOWN_NUMBER = /\b(47|340|754|763|765|767|769|77[0-4])\b/

const read = (file: string) => readFileSync(join(repoRoot, file), 'utf8')

const template = (file: string) => {
  const source = read(file)
  const end = source.lastIndexOf('</template>')
  const start = source.indexOf('<template>')
  return start === -1 || end === -1 ? '' : source.slice(start, end)
}

/** Mustache expressions and attribute values of a template, string literals removed. */
function expressions(text: string): Array<{ raw: string, code: string }> {
  const mustaches = [...text.matchAll(/\{\{([\s\S]*?)\}\}/g)].map(match => match[1]!)
  const attributes = [...text.matchAll(/\s[:@\w.-]+="([^"]*)"/g)].map(match => match[1]!)
  return [...mustaches, ...attributes].map(raw => ({
    raw,
    code: raw.replace(/'[^']*'|`[^`]*`/g, '\'\''),
  }))
}

/** Raw protocol fields or bare protocol numbers that reach a template outside protocolLabel. */
export function unlabelledProtocolUses(text: string): string[] {
  const found: string[] = []
  for (const { raw, code } of expressions(text)) {
    if (RAW_PROTOCOL.test(code) && !/protocolLabel\(/.test(code)) found.push(raw.trim())
  }
  for (const match of text.matchAll(/\{\{([\s\S]*?)\}\}/g)) {
    const code = match[1]!.replace(/'[^']*'|`[^`]*`/g, '\'\'')
    if (KNOWN_NUMBER.test(code) && !/protocolLabel\(/.test(code)) found.push(match[1]!.trim())
  }
  return found
}

describe('protocol labels', () => {
  it('reads the guarded pages and components', () => {
    // Without these files an empty scan would pass every assertion below.
    for (const file of GUARDED) expect(() => read(file)).not.toThrow()
    expect(GUARDED.every(file => template(file).length > 0)).toBe(true)
  })

  it.each(GUARDED)('%s shows no raw protocol field or bare protocol number in its template', (file) => {
    expect(unlabelledProtocolUses(template(file))).toEqual([])
  })

  it.each(LABEL_SOURCES)('%s takes its version text from protocolLabel', (file) => {
    expect(read(file)).toMatch(/\bprotocolLabel\(/)
  })

  it('catches a raw protocol field and a bare protocol number in a template', () => {
    // Without these the rule could pass by matching nothing at all.
    expect(unlabelledProtocolUses(`<p>{{ row.protocolVersion }}</p>`)).toHaveLength(1)
    expect(unlabelledProtocolUses(`<X :entries="stats.protocolVersions" />`)).toHaveLength(1)
    expect(unlabelledProtocolUses(`<p>{{ 47 }}</p>`)).toHaveLength(1)
    expect(unlabelledProtocolUses(`<p>{{ protocolLabel(row.protocolVersion, 'en') }}</p>`)).toEqual([])
    expect(unlabelledProtocolUses(`<p :x="by === 'protocol' ? a : b">{{ name }}</p>`)).toEqual([])
  })
})
