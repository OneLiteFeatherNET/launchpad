import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { protocolLabel } from '../../layers/threats/utils/minecraftVersions'
import { repoRoot } from '../helpers/sources'

/**
 * Every place that shows a protocol number goes through protocolLabel, so an
 * unknown number reads the same in the ranking, in a session and in a facet.
 */
const CALLERS = [
  'pages/threat-landscape/index.vue',
  'pages/threat-landscape/bots/[ip].vue',
  'layers/threats/utils/facets.ts',
]

describe('protocol number labels', () => {
  it.each(CALLERS)('%s shows protocol numbers through protocolLabel', (path) => {
    expect(readFileSync(join(repoRoot, path), 'utf8')).toContain('protocolLabel(')
  })

  it('gives the same text for an unknown number in German and English wherever it is shown', () => {
    expect(protocolLabel(999, 'de')).toBe('Protokoll 999 (unbekannt)')
    expect(protocolLabel(999, 'en')).toBe('protocol 999 (unknown)')
  })
})
