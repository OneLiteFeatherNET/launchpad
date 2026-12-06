// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BotTable from '../../layers/threats/components/BotTable.vue'
import ThreatRankList from '../../layers/threats/components/ThreatRankList.vue'
import ThreatSeriesChart from '../../layers/threats/components/ThreatSeriesChart.vue'
import ThreatStatTiles from '../../layers/threats/components/ThreatStatTiles.vue'
import type { BotSummary } from '../../layers/threats/types'

const bot = (overrides: Partial<BotSummary>): BotSummary => ({
  ip: '203.0.113.7',
  asn: 64500,
  asOrg: 'Example Hosting',
  country: 'DE',
  firstSeen: '2026-12-05T11:48:00Z',
  lastSeen: '2026-12-05T11:57:02Z',
  sessions: 2,
  maxStage: 'chat_or_command',
  lastBrand: 'vanilla',
  usernames: ['alex'],
  ...overrides,
})

const labels = {
  ip: 'Address', asOrg: 'AS organisation', country: 'Country', firstSeen: 'First seen',
  lastSeen: 'Last seen', sessions: 'Sessions', stage: 'Furthest stage', brand: 'Client brand',
  usernames: 'Usernames',
  loginsAs: 'Logins as',
  emptyName: '(empty)', open: 'Details', justNow: 'just now', none: 'none',
}
const stageLabels = { ping: 'ping', login: 'login', chat_or_command: 'chat or command', payload: 'payload' }

describe('ThreatStatTiles', () => {
  it('shows each total with its label and not available for null', () => {
    const wrapper = mount(ThreatStatTiles, {
      props: {
        locale: 'en',
        notAvailable: 'not available',
        tiles: [
          { key: 'handshakes', label: 'Handshakes', value: 1234 }, { key: 'uniqueSources', label: 'Unique sources', value: null },
        ],
      },
    })
    const items = wrapper.findAll('li')
    expect(items).toHaveLength(2)
    expect(items[0]!.text()).toContain('Handshakes')
    expect(items[0]!.text()).toContain('1,234')
    expect(items[1]!.text()).toContain('not available')
    expect(items[1]!.text()).not.toContain('0')
  })
})

describe('ThreatSeriesChart', () => {
  const points = [
    { t: '2026-11-28T12:00:00Z', statusPings: 10, logins: 2 }, { t: '2026-11-28T18:00:00Z', statusPings: 12, logins: 0 },
  ]

  it('is an image with a label and a visually hidden table of the same values', () => {
    const wrapper = mount(ThreatSeriesChart, {
      props: {
        points,
        locale: 'en',
        labels: { title: 'Status pings and login attempts', statusPings: 'Status pings', logins: 'Login attempts', time: 'Time', timeZoneNote: 'Times in Europe/Berlin' },
      },
    })
    const svg = wrapper.find('svg')
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('Status pings and login attempts')
    const rows = wrapper.findAll('table tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('10')
    expect(wrapper.find('table').classes()).toContain('sr-only')
  })
})

describe('ThreatRankList', () => {
  it('renders one row per entry with its count, largest bar first', () => {
    const wrapper = mount(ThreatRankList, {
      props: {
        title: 'Top countries',
        botText: false,
        otherLabel: 'other',
        emptyLabel: 'No data yet',
        entries: [{ key: 'US', count: 500 }, { key: 'DE', count: 300 }],
      },
    })
    const rows = wrapper.findAll('li')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('500')
    expect(rows[0]!.html()).toContain('width: 100%')
  })

  it('labels the catch-all entry with the given text', () => {
    const wrapper = mount(ThreatRankList, {
      props: {
        title: 'Commands',
        botText: true,
        otherLabel: 'other',
        emptyLabel: 'No data yet',
        entries: [{ key: 'other', count: 4 }],
      },
    })
    expect(wrapper.text()).toContain('other')
  })

  it('shows the empty label for an empty ranking', () => {
    const wrapper = mount(ThreatRankList, {
      props: { title: 'Brands', botText: true, otherLabel: 'other', emptyLabel: 'No data yet', entries: [] },
    })
    expect(wrapper.text()).toContain('No data yet')
  })
})

describe('BotTable', () => {
  it('renders one row per bot with a link to its detail page', () => {
    const wrapper = mount(BotTable, {
      props: {
        bots: [bot({}), bot({ ip: '198.51.100.9', usernames: [] })],
        locale: 'en',
        now: Date.parse('2026-12-05T12:00:00Z'),
        labels,
        stageLabels,
      },
    })
    const rows = wrapper.findAll('li')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.find('a').attributes('href')).toBe('/en/threat-landscape/bots/203.0.113.7')
  })

  it('shows a bot username as text, never as an element', () => {
    const wrapper = mount(BotTable, {
      props: {
        bots: [bot({ usernames: ['<img src=x onerror="alert(1)">'] })],
        locale: 'en',
        now: Date.parse('2026-12-05T12:00:00Z'),
        labels,
        stageLabels,
      },
    })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('<img src=x onerror="alert(1)">')
  })
})
