// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import GroupBots from '../../layers/threats/components/GroupBots.vue'
import GroupRow from '../../layers/threats/components/GroupRow.vue'
import GroupTable from '../../layers/threats/components/GroupTable.vue'
import GroupToggle from '../../layers/threats/components/GroupToggle.vue'
import type { GroupItem, BotSummary } from '../../layers/threats/types'
import type { ExpansionState } from '../../layers/threats/utils/expansionState'
import type { GroupLabels } from '../../layers/threats/utils/viewLabels'

const NOW = Date.parse('2026-12-05T12:00:00Z')
const HOSTILE = '<img src=x onerror="alert(1)">'

const group = (overrides: Partial<GroupItem> = {}): GroupItem => ({
  key: '64500',
  asn: 64500,
  asOrg: 'Example Hosting',
  country: null,
  protocolVersion: null,
  bots: 4,
  sessions: 9,
  firstSeen: '2026-12-05T11:48:00Z',
  lastSeen: '2026-12-05T11:57:02Z',
  maxStage: 'login',
  ...overrides,
})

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

const labels: GroupLabels = {
  group: 'Group', bots: 'Bots', sessions: 'Sessions', firstSeen: 'First seen', lastSeen: 'Last seen',
  stage: 'Furthest stage', unknown: 'unknown', expand: 'Show bots', loading: 'Loading',
  unavailable: 'Unavailable', retry: 'Try again', noBots: 'No bots in this group.',
  showAll: 'Show all bots in this group', truncated: 'Only the first 50 groups are shown.',
  generatedAt: 'As of', none: 'none', justNow: 'just now',
  unknownNote: 'This group cannot be filtered in the list; the list shows all bots.',
}
const stageLabels = { ping: 'ping', login: 'login', chat_or_command: 'chat or command', payload: 'payload' }
const closed: ExpansionState = { open: false, status: 'idle', canRetry: true, bots: [] }

describe('GroupToggle', () => {
  it('marks the selected option with aria-pressed', () => {
    const wrapper = mount(GroupToggle, {
      props: { modelValue: 'asn', labels: { label: 'Group by', asn: 'AS', country: 'Country' } },
    })
    const buttons = wrapper.findAll('button')
    expect(buttons).toHaveLength(2)
    expect(buttons[0]!.attributes('aria-pressed')).toBe('true')
    expect(buttons[1]!.attributes('aria-pressed')).toBe('false')
  })

  it('selects the other option on Enter and on Space', async () => {
    const wrapper = mount(GroupToggle, {
      props: { modelValue: 'asn', labels: { label: 'Group by', asn: 'AS', country: 'Country' } },
    })
    const country = wrapper.findAll('button')[1]!
    await country.trigger('keydown', { key: 'Enter' })
    await country.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['country'], ['country']])
  })
})

describe('GroupRow disclosure', () => {
  const mountRow = (expansion: ExpansionState) => mount(GroupRow, {
    props: {
      group: group(), index: 0, by: 'asn', locale: 'en', now: NOW, stageLabels, labels, expansion,
    },
  })

  it('exposes aria-expanded and aria-controls of the bots row', () => {
    const wrapper = mountRow(closed)
    const button = wrapper.find('button')
    expect(button.attributes('aria-expanded')).toBe('false')
    const controls = button.attributes('aria-controls')
    expect(controls).toBeTruthy()
    expect(wrapper.find(`#${controls}`).exists()).toBe(true)
  })

  it('reports aria-expanded true when open', () => {
    const wrapper = mountRow({ ...closed, open: true, status: 'ready', bots: [bot()] })
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true')
  })

  it('toggles on Enter and on Space', async () => {
    const wrapper = mountRow(closed)
    const button = wrapper.find('button')
    await button.trigger('keydown', { key: 'Enter' })
    await button.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('toggle')).toHaveLength(2)
  })
})

describe('hostile AS names', () => {
  it('renders an AS name with an HTML tag as text and creates no element', () => {
    const wrapper = mount(GroupTable, {
      props: {
        groups: [group({ asOrg: HOSTILE })],
        by: 'asn',
        locale: 'en',
        now: NOW,
        stageLabels,
        labels,
        expansions: {},
        truncated: false,
        generatedAt: '2026-12-05T12:00:00Z',
      },
    })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain(HOSTILE)
  })
})

describe('GroupTable', () => {
  const mountTable = (groups: GroupItem[], truncated = false) => mount(GroupTable, {
    props: {
      groups,
      by: 'asn',
      locale: 'en',
      now: NOW,
      stageLabels,
      labels,
      expansions: {},
      truncated,
      generatedAt: '2026-12-05T12:00:00Z',
    },
  })

  it('renders one row per group with label, bots, sessions, dates and stage', () => {
    const wrapper = mountTable([group(), group({ key: '64501', asn: 64501, asOrg: 'Other Net', bots: 1 })])
    const rows = wrapper.findAll('tbody > tr:first-child')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('AS 64500')
    expect(rows[0]!.text()).toContain('Example Hosting')
    expect(rows[0]!.text()).toContain('4')
    expect(rows[0]!.text()).toContain('login')
    expect(rows[0]!.find('time').exists()).toBe(true)
    expect(rows[1]!.text()).toContain('Other Net')
  })

  it('shows the truncation note only when the document is truncated', () => {
    expect(mountTable([group()], true).text()).toContain('Only the first 50 groups are shown.')
    expect(mountTable([group()], false).text()).not.toContain('Only the first 50 groups are shown.')
  })

  it('shows the generation time of the document', () => {
    const wrapper = mountTable([group()])
    expect(wrapper.find('time[datetime="2026-12-05T12:00:00Z"]').exists()).toBe(true)
  })
})

describe('GroupBots', () => {
  const ready = (bots: BotSummary[]): ExpansionState => ({ open: true, status: 'ready', canRetry: true, bots })

  const mountBots = (expansion: ExpansionState, by: 'asn' | 'country' = 'asn', key = '64500') => mount(GroupBots, {
    props: { expansion, by, groupKey: key, locale: 'en', now: NOW, stageLabels, labels },
  })

  it('renders one two-line item per bot', () => {
    const wrapper = mountBots(ready([bot(), bot({ ip: '198.51.100.9', usernames: [] })]))
    const items = wrapper.findAll('li')
    expect(items).toHaveLength(2)
    expect(items[0]!.find('a').attributes('href')).toBe('/en/threat-landscape/bots/203.0.113.7')
  })

  it('renders at most twenty bots', () => {
    const many = Array.from({ length: 21 }, (_, i) => bot({ ip: `203.0.113.${i + 1}` }))
    expect(mountBots(ready(many)).findAll('li')).toHaveLength(20)
  })

  it('offers the unavailable state with a retry that emits once', async () => {
    const wrapper = mountBots({ open: true, status: 'unavailable', canRetry: true, bots: [] })
    expect(wrapper.text()).toContain('Unavailable')
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('links to the filtered bot list of the group', () => {
    const wrapper = mountBots(ready([bot()]))
    expect(wrapper.find('a[href="/en/threat-landscape/bots?asn=64500"]').exists()).toBe(true)
  })

  it('links an unknown group to the unfiltered list', () => {
    const wrapper = mountBots(ready([bot()]), 'asn', 'unknown')
    expect(wrapper.find('a[href="/en/threat-landscape/bots"]').exists()).toBe(true)
  })

  it('says that an unknown group is not filtered in the list, whatever its expansion state', () => {
    const wrapper = mountBots({ open: true, status: 'idle', canRetry: false, bots: [] }, 'asn', 'unknown')
    expect(wrapper.text()).toContain(labels.unknownNote)
    expect(wrapper.find('a[href="/en/threat-landscape/bots"]').exists()).toBe(true)
  })
})
