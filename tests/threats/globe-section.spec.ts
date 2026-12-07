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
// The canvas is replaced by an empty component: happy-dom has no 2D context to draw on.
vi.mock('../../layers/threats/components/GlobeCanvas.client.vue', () => ({
  __esModule: true,
  default: { name: 'GlobeCanvas', render: () => null },
}))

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
  interact: 'Globe: drag to turn, Ctrl or Cmd with the wheel or a pinch to zoom, arrow keys turn, plus and minus zoom, 0 resets the view',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  reset: 'Reset view',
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

  it('makes the globe container focusable with its translated label', () => {
    const host = mounted('ready').find('[data-globe-host]')
    expect(host.attributes('tabindex')).toBe('0')
    expect(host.attributes('role')).toBe('group')
    expect(host.attributes('aria-label')).toBe(labels.interact)
  })

  it('does not hide the globe container from assistive technology', () => {
    const host = mounted('ready').find('[data-globe-host]')
    expect(host.attributes('aria-hidden')).toBeUndefined()
  })

  it('renders the three zoom and reset buttons with their names once the canvas is requested', async () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const wrapper = mounted('ready')
    await wrapper.vm.$nextTick()
    const names = wrapper.findAll('button').map(button => button.attributes('aria-label'))
    expect(names).toEqual(['Zoom in',
'Zoom out',
'Reset view'])
  })

  it('renders no zoom or reset buttons before the canvas is requested', () => {
    expect(mounted('ready').findAll('button')).toHaveLength(0)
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
