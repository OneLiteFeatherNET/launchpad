// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LiveIndicator from '../../layers/threats/components/LiveIndicator.vue'

const labels = { live: 'Live', polling: 'Updates are checked every minute.' }

describe('LiveIndicator', () => {
  it('shows "Live" while the stream is connected', () => {
    const wrapper = mount(LiveIndicator, { props: { live: true, polling: false, labels } })
    expect(wrapper.text()).toContain('Live')
  })

  it('does not show "Live" while the rows are polled', () => {
    const wrapper = mount(LiveIndicator, { props: { live: false, polling: true, labels } })
    expect(wrapper.text()).not.toContain('Live')
  })

  it('shows the polling notice on fallback', () => {
    const wrapper = mount(LiveIndicator, { props: { live: false, polling: true, labels } })
    expect(wrapper.text()).toContain('Updates are checked every minute.')
  })

  it('shows neither text while the page is hidden and nothing is connected', () => {
    const wrapper = mount(LiveIndicator, { props: { live: false, polling: false, labels } })
    expect(wrapper.text()).toBe('')
  })

  it('does not show the polling notice while the stream is connected', () => {
    const wrapper = mount(LiveIndicator, { props: { live: true, polling: false, labels } })
    expect(wrapper.text()).not.toContain('Updates are checked every minute.')
  })
})
