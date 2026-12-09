import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { THREAT_FAQ } from '../../layers/threats/utils/faq'
import { repoRoot } from '../helpers/sources'

type Messages = Record<string, unknown>

function messages(code: 'de' | 'en'): Messages {
  return JSON.parse(readFileSync(join(repoRoot, `i18n/locales/${code}.json`), 'utf8'))
}

function lookup(dict: Messages, key: string): string {
  const value = key.split('.').reduce<unknown>(
    (node, part) => (node && typeof node === 'object' ? (node as Messages)[part] : undefined),
    dict,
  )
  return typeof value === 'string' ? value : ''
}

const REQUIRED_QUESTIONS = [
  'threats.faq.honeypot.question',
  'threats.faq.rows.question',
  'threats.faq.listed.question',
  'threats.faq.passwords.question',
  'threats.faq.sources.question',
  'threats.faq.retention.question',
  'threats.faq.removal.question',
  'threats.faq.stages.question',
  'threats.faq.version.question',
  'threats.faq.scope.question',
  'threats.faq.loading.question',
]

/** vue-i18n writes an at-sign as {'@'}; t() returns the plain character. */
const renderMessage = (raw: string): string => raw.replace(/\{'@'\}/g, '@')

const CONTACT = 'contact@onelitefeather.net'

function answerKeyOf(questionKey: string): string {
  const entry = THREAT_FAQ.find(item => item.questionKey === questionKey)
  if (!entry) throw new Error(`no FAQ entry for ${questionKey}`)
  return entry.answerKey
}

describe('threat FAQ: coverage', () => {
  it('lists every required question of the threat-faq spec', () => {
    const keys = THREAT_FAQ.map(item => item.questionKey)
    expect(keys).toEqual(expect.arrayContaining(REQUIRED_QUESTIONS))
  })

  it('lists each question once', () => {
    const keys = THREAT_FAQ.map(item => item.questionKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it.each(['de', 'en'] as const)('%s: every question has text', (code) => {
    const dict = messages(code)
    for (const item of THREAT_FAQ) {
      expect(lookup(dict, item.questionKey), item.questionKey).not.toBe('')
    }
  })

  it.each(['de', 'en'] as const)('%s: every question has an answer', (code) => {
    const dict = messages(code)
    for (const item of THREAT_FAQ) {
      expect(lookup(dict, item.answerKey), item.answerKey).not.toBe('')
    }
  })
})

describe('threat FAQ: the reading guide lives in the answers', () => {
  it.each(['de', 'en'] as const)('%s: the scope answer says the figures are not a census', (code) => {
    const answer = lookup(messages(code), answerKeyOf('threats.faq.scope.question'))
    expect(answer).toMatch(code === 'de' ? /Serveradresse/ : /server address/)
    expect(answer).toMatch(code === 'de' ? /noch vollständig/ : /not complete/)
  })

  it.each(['de', 'en'] as const)('%s: the passwords answer states the 256 character cut', (code) => {
    const answer = lookup(messages(code), answerKeyOf('threats.faq.passwords.question'))
    expect(answer).toContain('256')
  })

  it.each(['de', 'en'] as const)('%s: the loading answer names the 7 day default and the browser', (code) => {
    const answer = lookup(messages(code), answerKeyOf('threats.faq.loading.question'))
    expect(answer).toMatch(code === 'de' ? /7 Tage/ : /seven days/)
    expect(answer).toMatch(code === 'de' ? /Browser/ : /browser/)
  })

  it.each(['de', 'en'] as const)('%s: the sources answer says the data is not from the address owner', (code) => {
    const answer = lookup(messages(code), answerKeyOf('threats.faq.sources.question'))
    expect(answer).toMatch(code === 'de' ? /nicht vom Inhaber/ : /not from the owner/)
  })
})

describe('threat FAQ: answers the notice must agree on', () => {
  it.each(['de', 'en'] as const)('%s: the passwords answer says passwords are not stored', (code) => {
    const answer = lookup(messages(code), answerKeyOf('threats.faq.passwords.question'))
    expect(answer).toMatch(code === 'de' ? /nicht gespeichert/ : /not stored/)
  })

  it.each(['de', 'en'] as const)('%s: the retention answer says 365 days', (code) => {
    const answer = lookup(messages(code), answerKeyOf('threats.faq.retention.question'))
    expect(answer).toMatch(code === 'de' ? /365 Tage/ : /365 days/)
  })

  it.each(['de', 'en'] as const)('%s: the removal answer names the contact address', (code) => {
    const answer = renderMessage(lookup(messages(code), answerKeyOf('threats.faq.removal.question')))
    expect(answer).toContain(CONTACT)
  })
})

describe('threat FAQ: simulated server entry', () => {
  it('lists thirteen entries, the simulated server entry last', () => {
    expect(THREAT_FAQ).toHaveLength(13)
    expect(THREAT_FAQ.at(-1)?.questionKey).toBe('threats.faq.simulation.question')
    expect(THREAT_FAQ.at(-1)?.answerKey).toBe('threats.faq.simulation.answer')
  })

  it.each(['de', 'en'] as const)('%s: the simulation question and answer exist', (code) => {
    const dict = messages(code)
    expect(lookup(dict, 'threats.faq.simulation.question')).not.toBe('')
    expect(lookup(dict, 'threats.faq.simulation.answer')).not.toBe('')
  })

  it.each(['de', 'en'] as const)('%s: the simulation answer says the players are generated, not real, and never named', (code) => {
    const answer = lookup(messages(code), 'threats.faq.simulation.answer')
    expect(answer).toMatch(code === 'de' ? /Paper-Server/ : /Paper server/)
    expect(answer).toMatch(code === 'de' ? /generiert/ : /generated/)
    expect(answer).toMatch(code === 'de' ? /keine echten Personen/ : /not real people/)
  })
})

describe('threat FAQ: login identity entry', () => {

  it('keeps the eleven existing question keys in their order', () => {
    expect(THREAT_FAQ.slice(0, 11).map(item => item.questionKey)).toEqual([
      'threats.faq.honeypot.question',
      'threats.faq.rows.question',
      'threats.faq.listed.question',
      'threats.faq.passwords.question',
      'threats.faq.sources.question',
      'threats.faq.scope.question',
      'threats.faq.loading.question',
      'threats.faq.retention.question',
      'threats.faq.removal.question',
      'threats.faq.stages.question',
      'threats.faq.version.question',
    ])
  })

  it.each(['de', 'en'] as const)('%s: the identity question and answer exist', (code) => {
    const dict = messages(code)
    expect(lookup(dict, 'threats.faq.identity.question')).not.toBe('')
    expect(lookup(dict, 'threats.faq.identity.answer')).not.toBe('')
  })

  it.each(['de', 'en'] as const)('%s: the identity answer says offline UUIDs derive from the name', (code) => {
    const answer = lookup(messages(code), 'threats.faq.identity.answer')
    expect(answer).toMatch(code === 'de' ? /Offline-UUID.*Namen|Namen.*Offline-UUID/ : /offline UUID.*username|username.*offline UUID/)
  })

  it.each(['de', 'en'] as const)('%s: the identity answer states that the page shows eight characters', (code) => {
    const answer = lookup(messages(code), 'threats.faq.identity.answer')
    expect(answer).toMatch(code === 'de' ? /acht Zeichen/ : /eight characters/)
  })

  it.each(['de', 'en'] as const)('%s: the identity answer does not say a UUID identifies a person', (code) => {
    const answer = lookup(messages(code), 'threats.faq.identity.answer')
    expect(answer).not.toMatch(/identifi/i)
  })
})

