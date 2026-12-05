// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BotSortHeader from '../../layers/threats/components/BotSortHeader.vue'
import { DEFAULT_SORT_STATE } from '../../layers/threats/utils/sortHeaders'

describe('BotSortHeader', () => {
  it('is a table header cell that holds a button', () => {
    const wrapper = mount(BotSortHeader, {
      props: { header: 'lastSeen', label: 'Last seen', state: DEFAULT_SORT_STATE },
    })
    expect(wrapper.element.tagName).toBe('TH')
    expect(wrapper.find('th > button').exists()).toBe(true)
  })

  it('carries aria-sort with its direction on the active header', () => {
    const wrapper = mount(BotSortHeader, {
      props: { header: 'lastSeen', label: 'Last seen', state: DEFAULT_SORT_STATE },
    })
    expect(wrapper.attributes('aria-sort')).toBe('descending')
  })

  it('carries aria-sort none on an inactive header', () => {
    const wrapper = mount(BotSortHeader, {
      props: { header: 'sessions', label: 'Sessions', state: DEFAULT_SORT_STATE },
    })
    expect(wrapper.attributes('aria-sort')).toBe('none')
  })

  it('emits its header when the button is activated', async () => {
    const wrapper = mount(BotSortHeader, {
      props: { header: 'sessions', label: 'Sessions', state: DEFAULT_SORT_STATE },
    })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('activate')).toEqual([['sessions']])
  })
})
