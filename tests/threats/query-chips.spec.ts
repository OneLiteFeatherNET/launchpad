// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import QueryChips from '../../layers/threats/components/QueryChips.vue'
import QueryError from '../../layers/threats/components/QueryError.vue'
import { useThreatQuery } from '../../layers/threats/composables/useThreatQuery'
import type { BotListQuery } from '../../layers/threats/utils/botListController'
import { parseQuery } from '../../layers/threats/utils/parseQuery'
import { botsUrl } from '../../layers/threats/utils/urls'

const BASE = 'https://api-lanius.onelitefeather.net'
const BASE_QUERY: BotListQuery = { sort: 'last_seen', stage: '', country: '', q: '' }

const errorLabels = {
  unknownKey: 'Unknown filter',
  malformedValue: 'Invalid value',
  unknownVersion: 'Unknown version',
  repeatedKey: 'Repeated filter',
  unterminatedQuote: 'Unclosed quote',
}

describe('query chips', () => {
  it('shows each valid token as a chip with its text', () => {
    const parsed = parseQuery('country:NL stage:payload')
    const wrapper = mount(QueryChips, { props: { tokens: parsed.tokens, removeLabel: 'Remove filter' } })
    const chips = wrapper.findAll('button')
    expect(chips).toHaveLength(2)
    expect(chips[0]!.text()).toContain('country:NL')
    expect(chips[1]!.text()).toContain('stage:payload')
  })

  it('emits the token of the chip that was clicked', async () => {
    const parsed = parseQuery('country:NL stage:payload')
    const wrapper = mount(QueryChips, { props: { tokens: parsed.tokens, removeLabel: 'Remove filter' } })
    await wrapper.findAll('button')[0]!.trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[parsed.tokens[0]]])
  })
})

describe('removing a chip', () => {
  it('removes its text from the query', () => {
    const query = useThreatQuery()
    query.setText('country:NL alex')
    query.removeToken(query.parsed.value.tokens[0]!)
    expect(query.text.value).toBe('alex')
  })

  it('removes its parameter from the next request', () => {
    const query = useThreatQuery()
    query.setText('country:NL')
    const patch = query.removeToken(query.parsed.value.tokens[0]!)
    expect(patch).toEqual({ country: '' })
    const url = new URL(botsUrl(BASE, { ...BASE_QUERY, ...patch }))
    expect(url.searchParams.has('country')).toBe(false)
  })
})

describe('an invalid token', () => {
  it('shows an inline error that names the token', () => {
    const parsed = parseQuery('colour:red')
    const wrapper = mount(QueryError, { props: { errors: parsed.errors, labels: errorLabels } })
    expect(wrapper.text()).toContain('Unknown filter')
    expect(wrapper.text()).toContain('colour:red')
  })

  it('is sent to no request, while the valid tokens are', () => {
    const query = useThreatQuery()
    const patch = query.setText('colour:red country:NL')
    const url = new URL(botsUrl(BASE, { ...BASE_QUERY, ...patch }))
    expect(url.searchParams.has('colour')).toBe(false)
    expect(url.searchParams.get('country')).toBe('NL')
    expect(query.parsed.value.errors).toHaveLength(1)
  })
})

describe('chips and request share one token list', () => {
  it('builds one chip per token and one request parameter per token', () => {
    const query = useThreatQuery()
    const patch = query.setText('country:NL asn:33915 stage:payload 83.82.')
    const tokens = query.parsed.value.tokens
    const wrapper = mount(QueryChips, { props: { tokens, removeLabel: 'Remove filter' } })
    expect(wrapper.findAll('button').map(button => button.text())).toEqual(tokens.map(token => token.raw))

    const url = new URL(botsUrl(BASE, { ...BASE_QUERY, ...patch }))
    for (const token of tokens) expect(url.searchParams.get(token.param)).toBe(token.value)
    expect(url.searchParams.get('q')).toBe('83.82.')
  })
})
