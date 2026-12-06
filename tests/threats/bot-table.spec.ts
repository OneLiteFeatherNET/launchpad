// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BotTable from '../../layers/threats/components/BotTable.vue'
import type { BotSummary } from '../../layers/threats/types'

const NOW = Date.parse('2026-12-05T12:00:00Z')

const bot = (overrides: Partial<BotSummary> = {}): BotSummary => ({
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
  usernames: 'Usernames', open: 'details', justNow: 'just now', none: 'none',
  loginsAs: 'Logins as', emptyName: '(empty)',
}
const stageLabels = { ping: 'ping', login: 'login', chat_or_command: 'chat or command', payload: 'payload' }

const mountTable = (props: Record<string, unknown> = {}) => mount(BotTable, {
  props: {
    bots: [bot(), bot({ ip: '198.51.100.9', usernames: [] })],
    locale: 'en',
    now: NOW,
    labels,
    stageLabels,
    ...props,
  },
})

describe('BotTable wide table', () => {
  it('has six column headers', () => {
    const headers = mountTable().findAll('thead th')
    expect(headers.map(header => header.text().replace(/[▲▼]/g, '').trim())).toEqual([
      'Address',
      'Furthest stage',
      'Client brand',
      'Sessions',
      'First seen',
      'Last seen',
    ])
  })

  it('marks the active sort header with aria-sort and the others with none', () => {
    const wrapper = mountTable({ sort: { header: 'lastSeen', direction: 'descending' } })
    const sorted = wrapper.findAll('thead th[aria-sort]')
    expect(sorted).toHaveLength(3)
    const active = wrapper.findAll('thead th[aria-sort="descending"]')
    expect(active).toHaveLength(1)
    expect(active[0]!.text()).toContain('Last seen')
    expect(wrapper.findAll('thead th[aria-sort="none"]')).toHaveLength(2)
  })

  it('has one body row per bot', () => {
    expect(mountTable().findAll('tbody tr')).toHaveLength(2)
  })

  it('shows no username as a column', () => {
    const headers = mountTable().findAll('thead th').map(header => header.text())
    expect(headers).not.toContain('Usernames')
  })

  it('emits the header of a sort button', async () => {
    const wrapper = mountTable()
    const sessions = wrapper.findAll('thead th button').find(button => button.text().includes('Sessions'))
    await sessions!.trigger('click')
    expect(wrapper.emitted('sort')).toEqual([['sessions']])
  })

  it('shows plain headers and no sort button when the table is not sortable', () => {
    const wrapper = mountTable({ sortable: false })
    expect(wrapper.findAll('thead button')).toHaveLength(0)
    expect(wrapper.findAll('thead th[aria-sort]')).toHaveLength(0)
  })
})

describe('BotTable narrow list', () => {
  it('renders one list item per bot', () => {
    const items = mountTable().findAll('ul > li')
    expect(items).toHaveLength(2)
  })

  it('renders each item as two lines: address and time, then the network facts', () => {
    const item = mountTable().findAll('ul > li')[0]!
    const lines = Array.from(item.element.children)
    expect(lines).toHaveLength(2)
    expect(lines[0]!.querySelector('a')!.getAttribute('href')).toBe('/en/threat-landscape/bots/203.0.113.7')
    expect(lines[1]!.textContent).toContain('Example Hosting')
  })
})

describe('BotTable login names', () => {
  it('shows the usernames of an address under the label "Logins as"', () => {
    const wrapper = mountTable({ bots: [bot({ usernames: ['alex'] })] })
    expect(wrapper.find('tbody tr').text()).toContain('Logins as')
    expect(wrapper.find('tbody tr').text()).toContain('alex')
  })

  it('shows no login line in the wide table for an address without usernames', () => {
    const wrapper = mountTable({ bots: [bot({ usernames: [] })] })
    expect(wrapper.find('tbody tr').text()).not.toContain('Logins as')
    expect(wrapper.find('tbody tr').text()).not.toContain('none')
  })

  it('shows no login line in the narrow list for an address without usernames', () => {
    const wrapper = mountTable({ bots: [bot({ usernames: [] })] })
    expect(wrapper.find('ul > li').text()).not.toContain('Logins as')
    expect(wrapper.find('ul > li').text()).not.toContain('none')
  })

  it('shows the empty-name marker for a username sent as an empty string', () => {
    const wrapper = mountTable({ bots: [bot({ usernames: [''] })] })
    expect(wrapper.find('tbody tr').text()).toContain('Logins as')
    expect(wrapper.find('tbody tr').text()).toContain('(empty)')
    expect(wrapper.find('ul > li').text()).toContain('(empty)')
  })

  it('shows the empty-name marker next to a real username', () => {
    const wrapper = mountTable({ bots: [bot({ usernames: ['', 'alex'] })] })
    expect(wrapper.text()).toContain('(empty)')
    expect(wrapper.text()).toContain('alex')
  })
})

