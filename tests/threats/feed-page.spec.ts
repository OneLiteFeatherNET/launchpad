// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, reactive, ref, shallowRef } from 'vue'
import OverviewPage from '../../pages/threat-landscape/index.vue'
import M3Button from '../../layers/base/components/M3Button.vue'
import M3Chip from '../../layers/base/components/M3Chip.vue'
import ThreatFacets from '../../layers/threats/components/ThreatFacets.vue'
import ThreatActivityFeed from '../../layers/threats/components/ThreatActivityFeed.vue'
import ThreatDbIpCredit from '../../layers/threats/components/ThreatDbIpCredit.vue'
import ThreatStatus from '../../layers/threats/components/ThreatStatus.vue'
import { parseBotList } from '../../layers/threats/utils/parseBots'
import { feedRows } from '../../layers/threats/utils/feedRows'
import { repoRoot } from '../helpers/sources'

// The auto-imports resolve to real modules in this config, so the runtime is replaced
// module by module: i18n returns the key as text, and the feed composable is a fake.
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key, locale: ref('en') }) }))
vi.mock('../../layers/content-core/composables/usePageSeo', () => ({ usePageSeo: () => undefined }))
vi.mock('../../layers/content-core/composables/useBreadcrumbs', () => ({ useBreadcrumbs: () => undefined }))
vi.mock('../../layers/base/utils/formatDate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../layers/base/utils/formatDate')>()),
  formatInstant: (value: string) => value,
}))
vi.mock('../../layers/threats/composables/useActivityFeed', () => ({ useActivityFeed: () => fakeFeed() }))
vi.mock('../../layers/threats/composables/useFacets', () => ({
  useFacets: () => ({
    outcomes: shallowRef({ country: { kind: 'pending' }, asn: { kind: 'pending' }, protocol: { kind: 'pending' } }),
    retry: vi.fn(),
  }),
}))
vi.mock('../../layers/threats/composables/useThreatMap', () => ({
  useThreatMap: () => ({ state: computed(() => 'empty'), points: computed(() => []), retry: vi.fn() }),
}))
vi.mock('../../layers/threats/composables/useThreatStats', () => ({
  useThreatStats: () => ({ state: shallowRef({ kind: 'loading' }), range: ref('7d'), retry: vi.fn() }),
}))

const fixture = JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures/bots-page.json'), 'utf8'))

/** A feed fake that holds the rows of the bot list fixture, as the real feed composable does. */
function fakeFeed() {
  const rows = feedRows(parseBotList(fixture)!)
  return {
    items: shallowRef(rows),
    status: computed(() => 'ready'),
    filters: reactive({ sort: 'last_seen', stage: '', country: '', q: '' }),
    applyFilters: vi.fn(),
    filtered: computed(() => false),
    stale: computed(() => false),
    live: ref(false),
    polling: ref(true),
    updatedAt: ref<string | null>(fixture.generatedAt),
    retry: vi.fn(),
    onStreamBot: () => () => {},
  }
}

/** The router link of Nuxt, as a plain anchor: the page's `to` buttons render their href. */
const NuxtLinkStub = defineComponent({
  props: { to: { type: String, required: true } },
  setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
})

const mountOverview = () => mount(OverviewPage, {
  global: {
    stubs: {
      NuxtLink: NuxtLinkStub,
      ThreatStatTiles: true,
      ThreatSeriesChart: true,
      ThreatRankList: true,
    },
    components: {
      M3Button,
      M3Chip,
      ThreatFacets,
      ThreatActivityFeed,
      ThreatDbIpCredit,
      ThreatStatus,
    },
  },
})

describe('overview feed', () => {
  const setup = () => mountOverview()

  it('renders one table row per address of the feed', () => {
    const wrapper = setup()
    const addresses = wrapper.findAll('table tbody tr a').map(link => link.text().replace(/\s*\(.*\)$/, ''))
    expect(addresses)
      .toEqual(['203.0.113.7',
'198.51.100.9',
'2001:db8::44'])
  })

  it('offers the search, the stage and the country filters through the query field', () => {
    const wrapper = setup()
    expect(wrapper.find('input[type="search"], input[role="combobox"], #threat-bot-country').exists()).toBe(true)
    expect(wrapper.find('#threat-bot-stage').exists()).toBe(true)
    expect(wrapper.find('#threat-bot-country').exists()).toBe(true)
    expect(wrapper.find('[role="search"]').exists()).toBe(true)
  })

  it('has a button to the full bot list', () => {
    const wrapper = setup()
    expect(wrapper.find('a[href="/en/threat-landscape/bots"]').exists()).toBe(true)
  })

  it('links to the groups page of the same locale', () => {
    const wrapper = setup()
    expect(wrapper.find('a[href="/en/threat-landscape/groups"]').exists()).toBe(true)
  })

  it('no longer repeats a reading guide above the FAQ', () => {
    const wrapper = setup()
    expect(wrapper.text()).not.toContain('threats.method.title')
    expect(wrapper.text()).not.toContain('threats.method.verdict')
  })


})

describe('feed description copy', () => {
  const feedDescription = (code: 'de' | 'en') => {
    const dict = JSON.parse(readFileSync(join(repoRoot, `i18n/locales/${code}.json`), 'utf8'))
    return String(dict.threats.feed.description)
  }

  it.each(['de', 'en'] as const)('%s: says the feed is live and polls only as the fallback', (code) => {
    const text = feedDescription(code)
    expect(text).not.toMatch(code === 'de' ? /jede Minute/ : /every minute/)
    expect(text).toMatch(/live/)
    expect(text).toMatch(code === 'de' ? /alle 60 Sekunden/ : /60 seconds/)
  })
})
