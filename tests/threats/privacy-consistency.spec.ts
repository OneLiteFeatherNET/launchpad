import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { THREAT_FAQ } from '../../layers/threats/utils/faq'
import { repoRoot } from '../helpers/sources'

type Messages = Record<string, unknown>

const privacySource = readFileSync(join(repoRoot, 'pages/privacy.vue'), 'utf8')
const honeypotSection = (privacySource.match(/id="mHoneypot"[\s\S]*?<\/section>/)?.[0] ?? '')
  .replace(/\s+/g, ' ')

function answerOf(code: 'de' | 'en', questionKey: string): string {
  const dict: Messages = JSON.parse(readFileSync(join(repoRoot, `i18n/locales/${code}.json`), 'utf8'))
  const entry = THREAT_FAQ.find(item => item.questionKey === questionKey)
  if (!entry) throw new Error(`no FAQ entry for ${questionKey}`)
  const value = entry.answerKey.split('.').reduce<unknown>(
    (node, part) => (node && typeof node === 'object' ? (node as Messages)[part] : undefined),
    dict,
  )
  // As t() does: vue-i18n writes an at-sign as {'@'}.
  return typeof value === 'string' ? value.replace(/\{'@'\}/g, '@') : ''
}

const privacyAddress = honeypotSection.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0]

describe('privacy consistency: honeypot section', () => {
  it('the privacy notice names the removal address', () => {
    expect(privacyAddress).toBe('contact@onelitefeather.net')
  })

  it('the privacy notice states a retention of 365 days', () => {
    expect(honeypotSection).toMatch(/365 Tage/)
  })
})

describe('privacy consistency: FAQ agrees with the notice', () => {
  it('the German retention answer states 365 days, as the notice does', () => {
    expect(answerOf('de', 'threats.faq.retention.question')).toMatch(/365 Tage/)
  })

  it('the English retention answer states 365 days', () => {
    expect(answerOf('en', 'threats.faq.retention.question')).toMatch(/365 days/)
  })

  it.each(['de', 'en'] as const)('%s: the removal answer gives the notice\'s address', (code) => {
    expect(answerOf(code, 'threats.faq.removal.question')).toContain(privacyAddress ?? '')
  })
})
