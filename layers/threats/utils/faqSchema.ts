import { THREAT_FAQ, type ThreatFaqEntry } from './faq'

/**
 * The schema.org FAQPage data for the overview, as plain input for
 * defineWebPage. It is a FAQPage node of its own, linked to the WebPage node
 * usePageSeo emits for the same URL (`#webpage`), so no second WebPage appears.
 * It carries the question and answer text of the visible FAQ and nothing else.
 */
export function faqPageData(
  pageUrl: string,
  translate: (key: string) => string,
  entries: readonly ThreatFaqEntry[] = THREAT_FAQ,
) {
  return {
    '@type': 'FAQPage',
    '@id': `${pageUrl}#faq`,
    isPartOf: { '@id': `${pageUrl}#webpage` },
    mainEntity: entries.map(entry => ({
      '@type': 'Question',
      name: translate(entry.questionKey),
      acceptedAnswer: { '@type': 'Answer', text: translate(entry.answerKey) },
    })),
  }
}
