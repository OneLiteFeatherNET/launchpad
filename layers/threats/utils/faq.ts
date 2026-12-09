/**
 * The questions the overview answers, in reading order. Keys only: the copy
 * lives in i18n/locales. No FAQPage markup: Google retired FAQ rich results
 * (tests/seo/retired-rich-results.spec.ts), so the visible disclosures are the
 * whole FAQ.
 */

export interface ThreatFaqEntry {
  questionKey: string
  answerKey: string
}

export const THREAT_FAQ: readonly ThreatFaqEntry[] = [
  { questionKey: 'threats.faq.honeypot.question', answerKey: 'threats.faq.honeypot.answer' },
  { questionKey: 'threats.faq.rows.question', answerKey: 'threats.faq.rows.answer' },
  { questionKey: 'threats.faq.listed.question', answerKey: 'threats.faq.listed.answer' },
  { questionKey: 'threats.faq.passwords.question', answerKey: 'threats.faq.passwords.answer' },
  { questionKey: 'threats.faq.sources.question', answerKey: 'threats.faq.sources.answer' },
  { questionKey: 'threats.faq.scope.question', answerKey: 'threats.faq.scope.answer' },
  { questionKey: 'threats.faq.loading.question', answerKey: 'threats.faq.loading.answer' },
  { questionKey: 'threats.faq.retention.question', answerKey: 'threats.faq.retention.answer' },
  { questionKey: 'threats.faq.removal.question', answerKey: 'threats.faq.removal.answer' },
  { questionKey: 'threats.faq.stages.question', answerKey: 'threats.faq.stages.answer' },
  { questionKey: 'threats.faq.version.question', answerKey: 'threats.faq.version.answer' },
  { questionKey: 'threats.faq.identity.question', answerKey: 'threats.faq.identity.answer' },
  { questionKey: 'threats.faq.simulation.question', answerKey: 'threats.faq.simulation.answer' },
]
