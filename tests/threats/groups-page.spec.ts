// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, ref } from 'vue'
import GroupsPage from '../../pages/threat-landscape/groups/index.vue'
import M3Button from '../../layers/base/components/M3Button.vue'
import M3Chip from '../../layers/base/components/M3Chip.vue'
import GroupTable from '../../layers/threats/components/GroupTable.vue'
import GroupToggle from '../../layers/threats/components/GroupToggle.vue'
import ThreatDbIpCredit from '../../layers/threats/components/ThreatDbIpCredit.vue'
import ThreatStatus from '../../layers/threats/components/ThreatStatus.vue'
import { groupViewState } from '../../layers/threats/utils/groupViewState'
import { parseGroups } from '../../layers/threats/utils/parseGroups'
import { repoRoot } from '../helpers/sources'

const API_BASE = 'https://api-lanius.onelitefeather.net'
const fixture = (name: string) => JSON.parse(readFileSync(join(repoRoot, `tests/threats/fixtures/${name}`), 'utf8'))

// The auto-imports resolve to real modules in this config. The page's own composable
// (groups) is a fake holding the fixture; the expansion runs for real with a fake fetch.
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key, locale: ref('en') }) }))
vi.mock('#app/nuxt', async (importOriginal) => ({
  ...await importOriginal<Record<string, unknown>>(),
  useRuntimeConfig: () => ({ public: { threatsApiBase: API_BASE } }),
}))
vi.mock('../../layers/content-core/composables/usePageSeo', () => ({ usePageSeo: () => undefined }))
vi.mock('../../layers/content-core/composables/useBreadcrumbs', () => ({ useBreadcrumbs: () => undefined }))
vi.mock('../../layers/base/utils/formatDate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../layers/base/utils/formatDate')>()),
  formatInstant: (value: string) => value,
}))

let outcome: Parameters<typeof groupViewState>[0] = { kind: 'pending' }
let payload: ReturnType<typeof fixture> | null = null
vi.mock('../../layers/threats/composables/useGroups', () => ({
  useGroups: () => {
    const by = ref<'asn' | 'country' | 'protocol'>('asn')
    const sort = ref('bots')
    return {
      by,
      sort,
      state: computed(() => groupViewState(outcome)),
      generatedAt: computed(() => payload?.generatedAt ?? null),
      retry: vi.fn(),
    }
  },
}))

const NuxtLinkStub = defineComponent({
  props: { to: { type: String, required: true } },
  setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
})

const mountGroups = () => mount(GroupsPage, {
  global: {
    stubs: { NuxtLink: NuxtLinkStub },
    components: { M3Button, M3Chip, GroupTable, GroupToggle, ThreatDbIpCredit, ThreatStatus },
  },
})

const showGroups = (name = 'groups-asn.json') => {
  payload = fixture(name)
  outcome = { kind: 'success', value: parseGroups(payload, payload!.by)! }
}

describe('groups page', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    outcome = { kind: 'pending' }
    payload = null
  })

  it('offers the toggle between AS and country, network selected by default', () => {
    showGroups()
    const wrapper = mountGroups()
    const toggles = wrapper.find('[role="group"][aria-label="threats.groups.by"]').findAll('button')
    expect(toggles.map(button => button.attributes('aria-pressed'))).toEqual(['true', 'false'])
  })

  it('shows one row per group with its bots and the group label', () => {
    showGroups()
    const wrapper = mountGroups()
    const rows = wrapper.findAll('table > tbody')
    expect(rows).toHaveLength(payload!.items.length)
    expect(rows[0]!.text()).toContain('AS 64496')
  })

  it('states the limit when the document holds fifty groups', () => {
    showGroups('groups-50.json')
    expect(mountGroups().text()).toContain('threats.groups.truncated')
  })

  it('does not state the limit below fifty groups', () => {
    showGroups('groups-asn.json')
    expect(mountGroups().text()).not.toContain('threats.groups.truncated')
  })

  it('shows the generation time of the figures', () => {
    showGroups()
    const wrapper = mountGroups()
    expect(wrapper.find(`time[datetime="${payload!.generatedAt}"]`).exists()).toBe(true)
  })

  it('states that a listed network is a source of scans and not a verdict', () => {
    showGroups()
    expect(mountGroups().text()).toContain('threats.groups.verdict')
  })

  it('credits DB-IP with a link', () => {
    showGroups()
    expect(mountGroups().find('a[href="https://db-ip.com/"]').exists()).toBe(true)
  })

  it('shows the unavailable state with retry and no table when the endpoint fails', () => {
    outcome = { kind: 'failure', reason: 'http', status: 503 }
    const wrapper = mountGroups()
    expect(wrapper.text()).toContain('threats.state.unavailable')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  it('shows the empty state for an empty list', () => {
    outcome = { kind: 'success', value: { generatedAt: '2026-12-05T12:00:00Z', by: 'asn', items: [] } }
    expect(mountGroups().text()).toContain('threats.state.empty')
  })

  it('expands a row with one bots request, and a second opening sends none', async () => {
    showGroups()
    const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify(fixture('bots-asn.json')), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mountGroups()
    const expand = wrapper.find('tbody button[aria-controls]')
    await expand.trigger('click')
    await flushPromises()
    await expand.trigger('click')
    await expand.trigger('click')
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]![0])).toContain('/v1/bots?')
    expect(String(fetchMock.mock.calls[0]![0])).toContain('asn=64496')
    expect(String(fetchMock.mock.calls[0]![0])).toContain('limit=20')
  })

  it('links the expansion to the bot list filtered by the group', async () => {
    showGroups()
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(fixture('bots-asn.json')), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })))
    const wrapper = mountGroups()
    await wrapper.find('tbody button[aria-controls]').trigger('click')
    await flushPromises()
    expect(wrapper.find('a[href="/en/threat-landscape/bots?asn=64496"]').exists()).toBe(true)
  })

  it('switches the grouping to country when the country option is chosen', async () => {
    showGroups()
    const wrapper = mountGroups()
    const country = wrapper.find('[role="group"][aria-label="threats.groups.by"]')
      .findAll('button')
      .find(button => button.text() === 'threats.groups.country')
    await country!.trigger('click')
    expect(wrapper.findComponent(GroupToggle).props('modelValue')).toBe('country')
  })

  it('reads no route query and fetches only through the groups composable', () => {
    const source = readFileSync(join(repoRoot, 'pages/threat-landscape/groups/index.vue'), 'utf8')
    expect(source).not.toMatch(/route\.query|useRoute\(|useFetch\(|useAsyncData\(|v-html/)
    expect(source).toMatch(/useGroups\(\)/)
  })
})

