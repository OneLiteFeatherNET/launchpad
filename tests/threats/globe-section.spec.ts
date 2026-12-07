// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ThreatGlobe from '../../layers/threats/components/ThreatGlobe.vue'
import type { ThreatEntry } from '../../layers/threats/types'
import type { GlobeArc } from '../../layers/threats/utils/globeArcs'

/**
 * The globe section without the canvas: the observer never fires, so the
 * library chunk is not requested. The section states the same facts as text.
 */
const ADDRESS = '198.51.100.23'
const labels = {
  title: 'Where the bots come from',
  caption: 'Locations are approximate.',
  empty: 'No source locations were seen in the last 24 hours yet.',
  unavailable: 'The map is unavailable.',
  retry: 'Try again',
  canvas: 'The globe needs a canvas.',
  noscript: 'The globe needs JavaScript.',
  listTitle: 'Top countries',
  none: 'none',
}

describe('ThreatGlobe section', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      disconnect() {}
      unobserve() {}
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const noArcs: GlobeArc[] = []
  const countries: ThreatEntry[] = [{ key: 'DE', count: 3 }]
  const TARGET = { lat: 60.17, lon: 24.94 }

  const mounted = (state: 'empty' | 'ready' = 'empty') => mount(ThreatGlobe, {
    props: {
      state,
      arcs: noArcs,
      labels,
      summary: 'Locations seen in the last 24 hours: 0. Live arcs: 0.',
      countries,
      target: TARGET,
    },
    slots: { credit: '<p>DB-IP credit</p>' },
  })

  it('renders the heading, the caption, the summary and the credit', () => {
    const text = mounted().text()
    expect(text).toContain('Where the bots come from')
    expect(text).toContain('Locations are approximate.')
    expect(text).toContain('Locations seen in the last 24 hours: 0.')
    expect(text).toContain('DB-IP credit')
  })

  it('does not render the canvas before the section is visible', () => {
    expect(mounted('ready').find('canvas').exists()).toBe(false)
  })

  it('hides the canvas host from assistive technology', () => {
    const host = mounted('ready').find('[data-globe-host]')
    expect(host.attributes('aria-hidden')).toBe('true')
  })

  it('shows the empty sentence in the empty state', () => {
    expect(mounted('empty').text()).toContain('No source locations were seen')
  })

  it('has no live region', () => {
    expect(mounted().find('[aria-live]').exists()).toBe(false)
  })

  it('contains no address from the data', () => {
    const wrapper = mount(ThreatGlobe, {
      props: {
        state: 'ready',
        arcs: noArcs,
        labels,
        summary: 'Locations seen in the last 24 hours: 0.',
        countries: [],
        target: TARGET,
      },
    })
    expect(wrapper.html()).not.toContain(ADDRESS)
  })

  it('renders no summary sentence while the figures are still loading', () => {
    const wrapper = mount(ThreatGlobe, {
      props: { state: 'loading', arcs: noArcs, labels, summary: null, countries: [], target: TARGET },
    })
    expect(wrapper.text()).not.toContain('Locations seen')
    expect(wrapper.find('p.text-body-medium.text-on-surface').exists()).toBe(false)
  })

  it('states in a noscript element that the globe needs JavaScript', () => {
    expect(mounted('ready').find('noscript').text()).toContain('The globe needs JavaScript.')
  })
})
