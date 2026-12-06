// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BotFilters from '../../layers/threats/components/BotFilters.vue'
import ThreatActivityFeed from '../../layers/threats/components/ThreatActivityFeed.vue'
import type { BotListQuery } from '../../layers/threats/utils/botListController'
import type { BotSummary } from '../../layers/threats/types'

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

const filters: BotListQuery = { sort: 'last_seen', stage: '', country: '', q: '' }

const filterLabels = {
  search: 'Search address or username',
  stage: 'Furthest stage',
  anyStage: 'Any stage',
  country: 'Country',
  sort: 'Sort by',
  stageNames: { ping: 'ping', login: 'login', chat_or_command: 'chat or command', payload: 'payload' },
  sortNames: { last_seen: 'Last seen', first_seen: 'First seen', sessions: 'Sessions' },
  query: {
    help: 'Filter with key:value tokens',
    remove: 'Remove filter',
    errors: {
      unknownKey: 'Unknown filter',
      malformedValue: 'Invalid value',
      unknownVersion: 'Unknown Minecraft version',
      repeatedKey: 'Filter given twice',
      unterminatedQuote: 'Missing closing quote',
    },
  },
}

const tableLabels = {
  ip: 'Address', asOrg: 'AS organisation', country: 'Country', firstSeen: 'First seen',
  lastSeen: 'Last seen', sessions: 'Sessions', stage: 'Furthest stage', brand: 'Client brand',
  usernames: 'Usernames',
  loginsAs: 'Logins as',
  emptyName: '(empty)', open: 'details', justNow: 'just now', none: 'none',
}

const stageLabels = { ping: 'ping', login: 'login', chat_or_command: 'chat or command', payload: 'payload' }

const mountFeed = () => mount(ThreatActivityFeed, {
  props: {
    items: [bot(), bot({ ip: '198.51.100.9' })],
    locale: 'en',
    filters,
    filterLabels,
    tableLabels,
    stageLabels,
  },
})

describe('ThreatActivityFeed filters', () => {
  it('uses BotFilters with the same labels as the bot list', () => {
    const wrapper = mountFeed()
    const filtersComponent = wrapper.findComponent(BotFilters)
    expect(filtersComponent.exists()).toBe(true)
    expect(filtersComponent.props('labels')).toEqual(filterLabels)
  })

  it('shows the search, stage and country controls and no sort control', () => {
    const wrapper = mountFeed()
    expect(wrapper.find('#threat-bot-search').exists()).toBe(true)
    expect(wrapper.find('#threat-bot-stage').exists()).toBe(true)
    expect(wrapper.find('#threat-bot-country').exists()).toBe(true)
    expect(wrapper.find('#threat-bot-sort').exists()).toBe(false)
  })

  it('hides the pagination control: the feed has no button', () => {
    expect(mountFeed().findAll('button')).toHaveLength(0)
  })

  it('renders one row per address', () => {
    expect(mountFeed().findAll('tbody tr')).toHaveLength(2)
  })
})
