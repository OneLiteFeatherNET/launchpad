import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

const read = (path: string) => readFileSync(join(repoRoot, path), 'utf8')

const OVERVIEW = 'pages/threat-landscape/index.vue'
const LIST = 'pages/threat-landscape/bots/index.vue'
const GROUPS = 'pages/threat-landscape/groups/index.vue'

describe('groups page: SEO', () => {
  it('sets title and description through i18n keys', () => {
    const text = read(GROUPS)
    expect(text).toMatch(/usePageSeo\(\{[\s\S]*title:\s*t\('threats\.groups\./)
    expect(text).toMatch(/description:\s*t\('threats\.groups\./)
  })

  it('is indexable: no noindex anywhere in the page', () => {
    expect(read(GROUPS)).not.toMatch(/noindex/)
  })

  it('renders the DB-IP credit', () => {
    expect(read(GROUPS)).toMatch(/<ThreatDbIpCredit\b/)
  })

  it('the DB-IP credit links to DB-IP', () => {
    expect(read('layers/threats/components/ThreatDbIpCredit.vue')).toMatch(/href="https:\/\/db-ip\.com\/?"/)
  })

  it.each([OVERVIEW, LIST])('%s links to the groups page of its locale', (path) => {
    expect(read(path)).toMatch(/`\/\$\{locale\}\/threat-landscape\/groups`/)
  })
})
