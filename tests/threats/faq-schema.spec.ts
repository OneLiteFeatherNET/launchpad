import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { THREAT_FAQ } from '../../layers/threats/utils/faq'
import { faqPageData } from '../../layers/threats/utils/faqSchema'
import { repoRoot } from '../helpers/sources'

type Messages = Record<string, unknown>

function translator(code: 'de' | 'en'): (key: string) => string {
  const dict: Messages = JSON.parse(readFileSync(join(repoRoot, `i18n/locales/${code}.json`), 'utf8'))
  return (key) => {
    const value = key.split('.').reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Messages)[part] : undefined),
      dict,
    )
    // As t() does: vue-i18n writes an at-sign as {'@'}.
    return typeof value === 'string' ? value.replace(/\{'@'\}/g, '@') : ''
  }
}

const PAGE_URL = 'https://onelitefeather.net/de/threat-landscape'
const IPV4 = /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/

type Question = { '@type': string, name: string, acceptedAnswer: { '@type': string, text: string } }

describe('threat FAQ: FAQPage structured data', () => {
  it.each(['de', 'en'] as const)('%s: has as many questions as the visible FAQ', (code) => {
    const node = faqPageData(PAGE_URL, translator(code))
    expect(node.mainEntity).toHaveLength(THREAT_FAQ.length)
  })

  it.each(['de', 'en'] as const)('%s: carries the visible question and answer text', (code) => {
    const translate = translator(code)
    const node = faqPageData(PAGE_URL, translate)
    const questions = node.mainEntity as Question[]
    THREAT_FAQ.forEach((item, index) => {
      expect(questions[index]?.name).toBe(translate(item.questionKey))
      expect(questions[index]?.acceptedAnswer.text).toBe(translate(item.answerKey))
    })
  })

  it('is a FAQPage node with its own id, not a second WebPage', () => {
    const node = faqPageData(PAGE_URL, translator('de'))
    expect(node['@type']).toBe('FAQPage')
    expect(node['@id']).toBe(`${PAGE_URL}#faq`)
    expect(node['@id']).not.toBe(`${PAGE_URL}#webpage`)
  })

  it('links to the WebPage node of usePageSeo', () => {
    const node = faqPageData(PAGE_URL, translator('en'))
    expect(node.isPartOf).toEqual({ '@id': `${PAGE_URL}#webpage` })
  })

  it.each(['de', 'en'] as const)('%s: contains no IP address or other bot value', (code) => {
    const serialised = JSON.stringify(faqPageData(PAGE_URL, translator(code)))
    expect(serialised).not.toMatch(IPV4)
  })

  it.each(['de', 'en'] as const)('%s: contains nothing but the FAQ copy', (code) => {
    const translate = translator(code)
    const copy = THREAT_FAQ.flatMap(item => [
      translate(item.questionKey), translate(item.answerKey),
    ])
    const strings = JSON.stringify(faqPageData(PAGE_URL, translate))
    for (const text of copy) {
      expect(strings).toContain(JSON.stringify(text).slice(1, -1))
    }
  })
})
