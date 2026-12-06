// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, reactive, ref, shallowRef } from 'vue'
import BotListPage from '../../pages/threat-landscape/bots/index.vue'
import M3Button from '../../layers/base/components/M3Button.vue'
import M3Chip from '../../layers/base/components/M3Chip.vue'
import BotFilters from '../../layers/threats/components/BotFilters.vue'
import BotTable from '../../layers/threats/components/BotTable.vue'
import ThreatFacets from '../../layers/threats/components/ThreatFacets.vue'
import ThreatDbIpCredit from '../../layers/threats/components/ThreatDbIpCredit.vue'
import ThreatStatus from '../../layers/threats/components/ThreatStatus.vue'
import { parseBotList } from '../../layers/threats/utils/parseBots'
import { repoRoot } from '../helpers/sources'

// The auto-imports resolve to real modules in this config, so the runtime is replaced
// module by module. The route is a variable each test sets before mounting.
const route = vi.hoisted(() => ({ query: {} as Record<string, unknown> }))

vi.mock('#app/composables/router', () => ({ useRoute: () => route }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key, locale: ref('en') }) }))
vi.mock('../../layers/content-core/composables/usePageSeo', () => ({ usePageSeo: () => undefined }))
vi.mock('../../layers/content-core/composables/useBreadcrumbs', () => ({ useBreadcrumbs: () => undefined }))
vi.mock('../../layers/base/utils/formatDate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../layers/base/utils/formatDate')>()),
  formatInstant: (value: string) => value,
}))

const fixture = JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures/bots-page.json'), 'utf8'))

/** A bot list fake: the rows of the fixture and the filters the page writes to. */
function fakeList(cursor: string | null = fixture.nextCursor) {
  return {
    filters: reactive({ sort: 'last_seen', stage: '', country: '', q: '' } as Record<string, string>),
    state: shallowRef({
      status: 'ready',
      rows: parseBotList(fixture)!.items,
      cursor,
      loadingMore: false,
    }),
    loadMore: vi.fn(),
    retry: vi.fn(),
    live: ref(false),
    polling: ref(true),
  }
}

let list: ReturnType<typeof fakeList>
vi.mock('../../layers/threats/composables/useBotList', () => ({ useBotList: () => list }))

// The facets fetch their groups in the browser on mount; the page test holds them pending.
vi.mock('../../layers/threats/composables/useFacets', () => ({
  useFacets: () => ({
    outcomes: shallowRef({ country: { kind: 'pending' }, asn: { kind: 'pending' }, protocol: { kind: 'pending' } }),
    retry: vi.fn(),
  }),
}))

const NuxtLinkStub = defineComponent({
  props: { to: { type: String, required: true } },
  setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
})

const mountList = () => mount(BotListPage, {
  global: {
    stubs: { NuxtLink: NuxtLinkStub },
    components: {
      M3Button, M3Chip, BotFilters, BotTable, ThreatFacets, ThreatDbIpCredit, ThreatStatus,
    },
  },
})

describe('bot list page', () => {
  it('shows the bots as a table with one row per address', () => {
    list = fakeList()
    route.query = {}
    const wrapper = mountList()
    expect(wrapper.findAll('table tbody tr')).toHaveLength(3)
  })

  it('shows a sort header for each sortable column, the last-seen one active', () => {
    list = fakeList()
    route.query = {}
    const wrapper = mountList()
    const headers = wrapper.findAll('th[aria-sort]')
    expect(headers.map(th => th.attributes('aria-sort')))
      .toEqual(['none',
'none',
'descending'])
  })

  it('sets the sort of the list when a sort header is activated', async () => {
    list = fakeList()
    route.query = {}
    const wrapper = mountList()
    await wrapper.find('th[aria-sort="none"] button').trigger('click')
    expect(list.filters.sort).toBe('sessions')
  })

  it('applies a valid AS number from the URL after mount', () => {
    list = fakeList()
    route.query = { asn: '64500' }
    mountList()
    expect(list.filters.asn).toBe('64500')
  })

  it('ignores an AS value from the URL that is not digits', () => {
    list = fakeList()
    route.query = { asn: 'abc' }
    mountList()
    expect(list.filters.asn).toBeUndefined()
  })

  it('shows the active AS filter and clears it with the all-networks control', async () => {
    list = fakeList()
    route.query = { asn: '64500' }
    const wrapper = mountList()
    await flushPromises()
    const reset = wrapper.find('[data-testid="all-networks"]')
    expect(reset.exists()).toBe(true)
    await reset.trigger('click')
    expect(list.filters.asn).toBe('')
  })

  it('offers load more while the API returns a cursor, and calls it on use', async () => {
    list = fakeList('next-page')
    route.query = {}
    const wrapper = mountList()
    const more = wrapper.findAll('button').find(button => button.text() === 'threats.bots.loadMore')
    expect(more).toBeDefined()
    await more!.trigger('click')
    expect(list.loadMore).toHaveBeenCalledTimes(1)
  })

  it('hides load more when the API returns no cursor', () => {
    list = fakeList(null)
    route.query = {}
    const wrapper = mountList()
    expect(wrapper.text()).not.toContain('threats.bots.loadMore')
  })

  it('links to the groups page of the same locale', () => {
    list = fakeList()
    route.query = {}
    const wrapper = mountList()
    expect(wrapper.find('a[href="/en/threat-landscape/groups"]').exists()).toBe(true)
  })

  it('does not rewrite the URL', () => {
    const source = readFileSync(join(repoRoot, 'pages/threat-landscape/bots/index.vue'), 'utf8')
    expect(source).not.toMatch(/router\.(replace|push)|navigateTo\(/)
  })
})
