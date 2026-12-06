import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * The groups page is listed in the sitemap for both locales with the alternate
 * link to the other one. Nothing writes that entry by hand: @nuxtjs/sitemap
 * takes every app page as a route, and `index-pages.ts` only adds a `lastmod`
 * for pages that have a derivable date, so an undated page such as the groups
 * page (like `/threat-landscape` and `/threat-landscape/bots`) relies on the
 * module's own entry. These checks pin the three things that would drop it:
 * the page file, an opt-out on the page, and a sitemap or route rule that
 * excludes it. The alternates come from i18n `strictSeo`, which only omits a
 * locale for a page with translated params, and the threat paths have none.
 */

const config = readFileSync(join(repoRoot, 'nuxt.config.ts'), 'utf8')
const GROUPS_PAGE = join(repoRoot, 'pages/threat-landscape/groups/index.vue')
const LOCALES = ['de', 'en']

/** The `sitemap.exclude` globs, read from nuxt.config.ts. */
function sitemapExcludes(): string[] {
  const block = /sitemap:\s*\{[\s\S]*?exclude:\s*\[([^\]]*)\]/.exec(config)?.[1]
  expect(block, 'sitemap.exclude is declared').toBeDefined()
  return [...block!.matchAll(/'([^']+)'/g)].map(([, glob]) => glob!)
}

describe('groups page in the sitemap', () => {
  it('is a page file the sitemap module reads as a route', () => {
    expect(existsSync(GROUPS_PAGE)).toBe(true)
  })

  it('is not opted out by the page itself', () => {
    expect(readFileSync(GROUPS_PAGE, 'utf8')).not.toMatch(/sitemap:\s*false/)
  })

  it('is not excluded by sitemap.exclude, which keeps the bot detail pages only', () => {
    expect(sitemapExcludes()).toEqual(['/*/threat-landscape/bots/*'])
  })

  it('has no route rule that opts the groups path out', () => {
    for (const locale of LOCALES) {
      const rule = new RegExp(`'/${locale}/threat-landscape/groups':[^\\n]*sitemap:\\s*false`)
      expect(config).not.toMatch(rule)
    }
    expect(config).not.toMatch(/'\/threat-landscape\/groups':[^\n]*sitemap:\s*false/)
  })

  it('takes its alternates from i18n strictSeo, with no translated slug to narrow them', () => {
    expect(config).toMatch(/strictSeo:\s*true/)
    // A translated slug is a map from locale to path, e.g. `'/x': { de: '...', en: '...' }`.
    // The threat paths have one slug for both locales, so no such map may exist.
    expect(config).not.toMatch(/['"]\/threat-landscape[^'"]*['"]\s*:\s*\{\s*(de|en)\s*:/)
  })
})
