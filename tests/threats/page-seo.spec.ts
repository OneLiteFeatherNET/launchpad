import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

const read = (path: string) => readFileSync(join(repoRoot, path), 'utf8')

const OVERVIEW = 'pages/threat-landscape/index.vue'
const LIST = 'pages/threat-landscape/bots/index.vue'
const DETAIL = 'pages/threat-landscape/bots/[ip].vue'

describe('threat pages: SEO', () => {
  it('the detail page is noindex, follow through usePageSeo', () => {
    expect(read(DETAIL)).toMatch(/usePageSeo\(\{[\s\S]*robots:\s*'noindex, follow'/)
  })

  it('the overview and the list are not noindex', () => {
    expect(read(OVERVIEW)).not.toMatch(/noindex/)
    expect(read(LIST)).not.toMatch(/noindex/)
  })

  it.each([OVERVIEW,
LIST,
DETAIL])('%s sets title and description from i18n keys', (path) => {
    const text = read(path)
    expect(text).toMatch(/title:\s*t\('threats\./)
    expect(text).toMatch(/description:\s*t\('threats\./)
  })

  it.each([OVERVIEW,
LIST,
DETAIL])('%s renders the DB-IP credit', (path) => {
    expect(read(path)).toMatch(/<ThreatDbIpCredit\b/)
  })

  it('the DB-IP credit links to DB-IP', () => {
    expect(read('layers/threats/components/ThreatDbIpCredit.vue')).toMatch(/href="https:\/\/db-ip\.com\/?"/)
  })
})
