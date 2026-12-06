// @vitest-environment happy-dom
import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import BotFilters from '../../layers/threats/components/BotFilters.vue'
import ThreatFacets from '../../layers/threats/components/ThreatFacets.vue'
import { useFacets } from '../../layers/threats/composables/useFacets'
import type { BotListQuery } from '../../layers/threats/utils/botListController'
import type { GroupDocument, RequestOutcome } from '../../layers/threats/types'
import {
  appendQueryToken,
  buildFacetSections,
  facetToken,
  type FacetSection,
} from '../../layers/threats/utils/facets'
import { parseGroups } from '../../layers/threats/utils/parseGroups'
import { groupsUrl } from '../../layers/threats/utils/urls'
import type { BotFilterLabels } from '../../layers/threats/utils/viewLabels'
import { repoRoot } from '../helpers/sources'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const API = 'https://api-lanius.onelitefeather.net'

// The composable reads its API base from the Nuxt runtime config, which this unit replaces.
vi.mock('#app/nuxt', async (importOriginal) => ({
  ...await importOriginal<Record<string, unknown>>(),
  useRuntimeConfig: () => ({ public: { threatsApiBase: API } }),
}))
const NOW = '2026-12-05T12:00:00Z'
const fixture = (name: string) => JSON.parse(readFileSync(join(repoRoot, `tests/threats/fixtures/${name}`), 'utf8'))

const item = (overrides: Record<string, unknown>) => ({
  asn: null, asOrg: null, country: null, protocolVersion: null, bots: 4, sessions: 9,
  firstSeen: '2026-12-05T11:48:00Z', lastSeen: '2026-12-05T11:57:02Z', maxStage: 'payload',
  ...overrides,
})

const countryDoc = parseGroups({
  generatedAt: NOW,
  by: 'country',
  items: [item({ key: 'DE', country: 'DE', bots: 7 })],
}, 'country') as GroupDocument
const asnDoc = parseGroups({
  generatedAt: NOW,
  by: 'asn',
  items: [item({ key: '64500', asn: 64500, asOrg: 'Example Hosting' }), item({ key: 'unknown' })],
}, 'asn') as GroupDocument
const protocolDoc = parseGroups({
  generatedAt: NOW,
  by: 'protocol',
  items: [item({ key: '47', protocolVersion: 47 }), item({ key: '-1', protocolVersion: -1, maxStage: 'ping' })],
}, 'protocol') as GroupDocument

const LABELS = {
  locale: 'en' as const,
  titles: { country: 'Countries', asn: 'Networks', protocol: 'Versions', stage: 'Stage' },
  unknown: 'unknown',
  stageNames: { ping: 'ping', login: 'login', chat_or_command: 'chat or command', payload: 'payload' },
}

const ready = (value: GroupDocument): RequestOutcome<GroupDocument> => ({ kind: 'success', value })

function sectionsFor(): FacetSection[] {
  const outcomes = { country: ready(countryDoc), asn: ready(asnDoc), protocol: ready(protocolDoc) }
  return buildFacetSections(outcomes, LABELS)
}

const FACET_LABELS = {
  title: 'Facets',
  description:'Click a value to add it to the search.',
  empty: 'No values.',
  loading: 'Loading',
  unavailable: 'Unavailable',
  retry: 'Try again',
}

const mountFacets = (sections: FacetSection[] = sectionsFor()) => mount(ThreatFacets, {
  props: { sections, labels: FACET_LABELS },
})

const rowButton = (wrapper: ReturnType<typeof mountFacets>, text: string) => {
  const found = wrapper.findAll('button').find(button => button.text().includes(text))
  if (!found) throw new Error(`no facet row with text ${text}`)
  return found
}

const BASE_QUERY: BotListQuery = { sort: 'last_seen', stage: '', country: '', q: '' }
const FILTER_LABELS: BotFilterLabels = {
  search: 'Search', stage: 'Stage', anyStage: 'Any stage', country: 'Country', sort: 'Sort',
  stageNames: LABELS.stageNames,
  sortNames: { last_seen: 'Last seen', first_seen: 'First seen', sessions: 'Sessions' },
  query: {
    help: 'Help', remove: 'Remove filter',
    errors: {
      unknownKey: 'Unknown filter', malformedValue: 'Invalid value', unknownVersion: 'Unknown version',
      repeatedKey: 'Repeated filter', unterminatedQuote: 'Unclosed quote',
    },
  },
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('facet values come from the groups URL', () => {
  it('requests country, AS and protocol with sort bots and a limit of eight, on mount', async () => {
    const fetchMock = vi.fn(async (_url: string) => ({ ok: true, json: async () => fixture('groups-asn.json') }))
    vi.stubGlobal('fetch', fetchMock)
    let facets!: ReturnType<typeof useFacets>
    mount(defineComponent({
      setup() {
        facets = useFacets()
        return () => h('div')
      },
    }))
    await flushPromises()
    const urls = fetchMock.mock.calls.map(call => String(call[0]))
    const expected = (['country',
'asn',
'protocol'] as const)
      .map(by => groupsUrl(API, { by, sort: 'bots', limit: 8 }))
    expect(urls.sort()).toEqual(expected.sort())
    expect(urls.every(url => url.endsWith('&limit=8'))).toBe(true)
    expect(facets.outcomes.value.country.kind).not.toBe('pending')
  })

  it('builds no facet request for a grouping the contract does not name', () => {
    expect(groupsUrl(API, { by: 'ip' as 'asn', sort: 'bots', limit: 8 })).toBeNull()
    expect(groupsUrl(API, { by: 'asn', sort: 'bots', limit: 9999 })).toBeNull()
  })

  it('shows the countries, networks and versions it received', async () => {
    const wrapper = mountFacets()
    expect(wrapper.text()).toContain('DE')
    expect(wrapper.text()).toContain('Example Hosting')
    expect(wrapper.text()).toContain('1.8-1.8.9')
  })
})

describe('a click appends its token to the query', () => {
  it('builds the token of a valid value', () => {
    expect(facetToken('country', 'DE')).toBe('country:DE')
    expect(facetToken('asn', '64500')).toBe('asn:64500')
    expect(facetToken('stage', 'payload')).toBe('stage:payload')
    expect(facetToken('protocol', '47')).toBe('protocol:47')
  })

  it('appends a token to an empty query and to a query that has text', () => {
    expect(appendQueryToken('', 'country:DE')).toBe('country:DE')
    expect(appendQueryToken('stage:payload', 'country:DE')).toBe('stage:payload country:DE')
    expect(appendQueryToken('free text', 'asn:64500')).toBe('free text asn:64500')
  })

  it('does not append a value that is not valid', () => {
    expect(facetToken('country', 'unknown')).toBeNull()
    expect(facetToken('protocol', '-1')).toBeNull()
    expect(appendQueryToken('', 'country:D')).toBeNull()
    expect(appendQueryToken('', 'protocol:-1')).toBeNull()
  })

  it('does not append a second value for a key the query already has', () => {
    expect(appendQueryToken('country:NL', 'country:DE')).toBeNull()
  })

  it('adds the token to the query field of the bot list and shows its chip', async () => {
    const wrapper = mount(BotFilters, {
      props: { modelValue: BASE_QUERY, labels: FILTER_LABELS },
    })
    const exposed = wrapper.vm as unknown as { appendToken: (token: string) => boolean }
    expect(exposed.appendToken('country:DE')).toBe(true)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')!.at(-1)![0]).toMatchObject({ country: 'DE' })
    expect(wrapper.text()).toContain('country:DE')
  })

  it('leaves the query alone when the token is not valid', () => {
    const wrapper = mount(BotFilters, {
      props: { modelValue: BASE_QUERY, labels: FILTER_LABELS },
    })
    const exposed = wrapper.vm as unknown as { appendToken: (token: string) => boolean }
    expect(exposed.appendToken('country:D')).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('a row click on country, AS, version or stage appends its token', () => {
  it('emits the country token for a country row', async () => {
    const wrapper = mountFacets()
    await rowButton(wrapper, 'DE').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['country:DE']])
  })

  it('emits the AS token for a network row', async () => {
    const wrapper = mountFacets()
    await rowButton(wrapper, 'Example Hosting').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['asn:64500']])
  })

  it('emits the protocol token for a version row, labelled with its release name', async () => {
    const wrapper = mountFacets()
    const row = rowButton(wrapper, '1.8-1.8.9')
    expect(row.text()).toContain('47')
    await row.trigger('click')
    expect(wrapper.emitted('select')).toEqual([['protocol:47']])
  })

  it('emits the stage token for a stage row', async () => {
    const wrapper = mountFacets()
    await rowButton(wrapper, 'payload').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['stage:payload']])
  })

  it('disables a row whose value is not valid, so no token is emitted', async () => {
    const wrapper = mountFacets()
    const unknown = rowButton(wrapper, 'unknown')
    const status = rowButton(wrapper, 'status ping')
    expect(unknown.attributes('disabled')).toBeDefined()
    expect(status.attributes('disabled')).toBeDefined()
    await unknown.trigger('click')
    await status.trigger('click')
    expect(wrapper.emitted('select')).toBeUndefined()
  })
})

describe('a long label wraps inside its column', () => {
  const longVersion: FacetSection = {
    by: 'protocol',
    title: 'Versions',
    state: 'ready',
    rows: [{ key: '-1', title: 'unbekannt / Status-Ping ohne Version', detail: null, bots: 3, token: null }],
  }

  it('gives the label element the wrapping classes', () => {
    const wrapper = mountFacets([longVersion])
    const label = wrapper.findAll('.font-mono').find(span => span.text() === 'unbekannt / Status-Ping ohne Version')
    expect(label, 'label element').toBeDefined()
    const wrapping = [
      'min-w-0',
      'whitespace-normal',
      'break-words',
    ]
    expect(label!.classes()).toEqual(expect.arrayContaining(wrapping))
  })

  it('lets the column shrink below its content width', () => {
    const wrapper = mountFacets([longVersion])
    const column = wrapper.find('h3').element.parentElement!
    expect(column.className).toContain('min-w-0')
  })
})

describe('facet states', () => {
  it('shows a loading state and an unavailable state with a retry that names the grouping', async () => {
    const sections: FacetSection[] = [
      { by: 'country', title: 'Countries', state: 'loading', rows: [] }, { by: 'asn', title: 'Networks', state: 'unavailable', rows: [] },
    ]
    const wrapper = mountFacets(sections)
    expect(wrapper.text()).toContain('Loading')
    const retry = wrapper.findAll('button').find(button => button.text().includes('Try again'))!
    await retry.trigger('click')
    expect(wrapper.emitted('retry')).toEqual([['asn']])
  })
})
