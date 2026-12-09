import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SIMULATION_INTERACTION_KEYS } from '../../layers/threats/utils/contract'
import { INTERACTION_LABEL_KEYS } from '../../layers/threats/utils/simulation'
import { repoRoot } from '../helpers/sources'

function messages(code: 'de' | 'en') {
  return JSON.parse(readFileSync(join(repoRoot, `i18n/locales/${code}.json`), 'utf8'))
}

function lookup(dict: Record<string, unknown>, key: string): string {
  const value = key.split('.').reduce<unknown>(
    (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
    dict,
  )
  return typeof value === 'string' ? value : ''
}

describe('simulation interaction labels', () => {
  it('names the six kinds in the fixed order', () => {
    expect(SIMULATION_INTERACTION_KEYS).toEqual(['mention',
'whisper',
'reply',
'plugins',
'version',
'op_command'])
  })

  it.each(SIMULATION_INTERACTION_KEYS)('maps %s to its own label key', (kind) => {
    expect(INTERACTION_LABEL_KEYS[kind]).toBe(`threats.simulation.interactions.${kind}`)
  })

  it.each(['de', 'en'] as const)('%s: every kind has a non-empty label', (code) => {
    for (const kind of SIMULATION_INTERACTION_KEYS) {
      expect(lookup(messages(code), INTERACTION_LABEL_KEYS[kind]), kind).not.toBe('')
    }
  })

  it.each(['de', 'en'] as const)('%s: labels hold no placeholder for a name', (code) => {
    for (const kind of SIMULATION_INTERACTION_KEYS) {
      expect(lookup(messages(code), INTERACTION_LABEL_KEYS[kind])).not.toMatch(/\{/)
    }
  })

  it('uses the German wording with umlauts', () => {
    expect(lookup(messages('de'), INTERACTION_LABEL_KEYS.mention)).toBe('Chat-Erwähnungen eines Fake-Spielers')
    expect(lookup(messages('de'), INTERACTION_LABEL_KEYS.op_command)).toBe('Versuche, Operator-Befehle auszuführen')
  })
})
