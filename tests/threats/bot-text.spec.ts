// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BotText from '../../layers/threats/components/BotText.vue'

/** BotText is the one component that renders a value a bot sent. */

describe('BotText', () => {
  it('renders markup as text and creates no image element', () => {
    const wrapper = mount(BotText, { props: { text: '<img src=x onerror="alert(1)">' } })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('<img src=x onerror="alert(1)">')
  })

  it('renders a URL as text and creates no link element', () => {
    const wrapper = mount(BotText, { props: { text: 'visit https://example.test/payload now' } })
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toContain('https://example.test/payload')
  })

  it('shows a right-to-left override in visible form', () => {
    const wrapper = mount(BotText, { props: { text: 'evil‮gnp' } })
    expect(wrapper.text()).toContain('[U+202E]')
    expect(wrapper.text()).not.toContain('‮')
  })

  it('keeps a 255-character token unchanged', () => {
    const token = 'a'.repeat(255)
    const wrapper = mount(BotText, { props: { text: token } })
    expect(wrapper.text()).toBe(token)
  })

  it('renders nothing for a missing value', () => {
    const wrapper = mount(BotText, { props: { text: null } })
    expect(wrapper.text()).toBe('')
  })

  it('renders the empty-name label, styled apart from a value, for an empty string', () => {
    const wrapper = mount(BotText, { props: { text: '', emptyLabel: '(empty)' } })
    const span = wrapper.find('span')
    expect(span.text()).toBe('(empty)')
    expect(span.classes()).toEqual(expect.arrayContaining(['italic', 'text-on-surface-variant']))
  })

  it('renders nothing for an empty string without a label', () => {
    const wrapper = mount(BotText, { props: { text: '' } })
    expect(wrapper.text()).toBe('')
  })

  it('renders nothing for a null value, even with a label', () => {
    const wrapper = mount(BotText, { props: { text: null, emptyLabel: '(empty)' } })
    expect(wrapper.text()).toBe('')
  })

  it('shows a name with a control character in visible form, not as the empty label', () => {
    const wrapper = mount(BotText, { props: { text: 'a\u0007b', emptyLabel: '(empty)' } })
    expect(wrapper.text()).not.toContain('(empty)')
    expect(wrapper.text()).not.toBe('')
  })
})
