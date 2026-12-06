import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { collectSourceFiles, relativeToRepo, repoRoot } from '../helpers/sources'

/**
 * Google retired FAQ rich results in May 2026. A FAQPage node now only adds a
 * second page node beside the WebPage, so no source may register one.
 */

const FAQ_PAGE_LITERAL = /['"]FAQPage['"]/

/**
 * The one exception: the threat overview's FAQ (openspec add-threat-grouping,
 * design D9). Its FAQPage node has its own @id and links to the WebPage by
 * `#webpage`, so it adds no page node beside the WebPage. The maintainer
 * decides whether D9 keeps it; drop this entry together with the schema file
 * if not.
 */
const ALLOWED_FAQ_PAGE_SOURCES = ['layers/threats/utils/faqSchema.ts']

const sourceFiles = [
  ...collectSourceFiles(
    [
      'layers',
      'pages',
      'layouts',
    ],
    ['.ts', '.vue'],
  ),
  `${repoRoot}/app.vue`,
]

describe('retired FAQPage markup', () => {
  it('matches the FAQPage literal in a schema row', () => {
    expect("      '@type': 'FAQPage',").toMatch(FAQ_PAGE_LITERAL)
  })

  it('scans a non-empty set of source files', () => {
    expect(sourceFiles.length).toBeGreaterThan(0)
  })

  it('registers no FAQPage in any source file outside the threat FAQ', () => {
    const offenders = sourceFiles
      .filter((file) => FAQ_PAGE_LITERAL.test(readFileSync(file, 'utf8')))
      .map(relativeToRepo)
      .filter((file) => !ALLOWED_FAQ_PAGE_SOURCES.includes(file))
    expect(offenders).toEqual([])
  })

  it('the threat FAQ exception still names a file that registers a FAQPage', () => {
    for (const file of ALLOWED_FAQ_PAGE_SOURCES) {
      expect(FAQ_PAGE_LITERAL.test(readFileSync(`${repoRoot}/${file}`, 'utf8')), file).toBe(true)
    }
  })
})
