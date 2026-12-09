import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * The overview reads top to bottom: the lead, then the figures and the feed,
 * then the links and the credit, and the FAQ last. The page is read as source
 * so the order of its sections is fixed without mounting the whole page.
 */
const source = readFileSync(join(repoRoot, 'pages/threat-landscape/index.vue'), 'utf8')
const template = source.slice(source.indexOf('<template>'))

const MARKERS = [
  'threats.overview.lead',
  '<M3Chip',
  '<ThreatStatTiles',
  '<ThreatSimulation',
  '<ThreatSeriesChart',
  '<ThreatRankList',
  '<ThreatActivityFeed',
  '<ThreatFacets',
  'threats.overview.openBots',
  '<ThreatDbIpCredit',
  '<ThreatFaq',
] as const

describe('overview section order', () => {
  it('finds every section once in the template', () => {
    for (const marker of MARKERS) {
      expect(template.split(marker).length - 1, marker).toBeGreaterThanOrEqual(1)
    }
  })

  it('places the sections in the order of the spec', () => {
    // The credit appears twice: under the globe, and again at the foot of the page.
    const positions = MARKERS.map(marker => (marker === '<ThreatDbIpCredit'
      ? template.lastIndexOf(marker)
      : template.indexOf(marker)))
    const sorted = [...positions].sort((a, b) => a - b)
    expect(positions).toEqual(sorted)
  })

  it('places the FAQ after the links and the credit, as the last section', () => {
    expect(template.indexOf('<ThreatFaq')).toBeGreaterThan(template.indexOf('<ThreatDbIpCredit'))
  })

  it('places the lead before any figure', () => {
    expect(template.indexOf('threats.overview.lead')).toBeLessThan(template.indexOf('<ThreatStatTiles'))
  })

  it('links the lead to the first FAQ question', () => {
    expect(template).toContain('href="#threat-faq-1"')
  })

  it('places the simulated server section after the totals and before the time series', () => {
    expect(template.indexOf('<ThreatSimulation')).toBeGreaterThan(template.indexOf('<ThreatStatTiles'))
    expect(template.indexOf('<ThreatSimulation')).toBeLessThan(template.indexOf('<ThreatSeriesChart'))
  })

  it('renders the simulated server section only when the stats carry a simulation', () => {
    const start = template.indexOf('<ThreatSimulation')
    const tag = template.slice(start, template.indexOf('>', start) + 1)
    expect(tag).toContain('v-if="figures.simulation"')
  })

  it('uses no v-html', () => {
    expect(source).not.toContain('v-html')
  })
})

describe('globe section position', () => {
  it('places the globe after the lead and before the range chips', () => {
    const globe = template.indexOf('<ThreatGlobe')
    expect(globe).toBeGreaterThan(template.indexOf('threats.overview.lead'))
    expect(globe).toBeLessThan(template.indexOf('<M3Chip'))
  })

  it('defines the fixed target of the globe in the page, at Helsinki', () => {
    expect(source).toContain('60.17')
    expect(source).toContain('24.94')
  })

  it('takes the target from no API response', () => {
    expect(source).not.toMatch(/target\s*=\s*(stats|feed|figures)/)
  })
})
