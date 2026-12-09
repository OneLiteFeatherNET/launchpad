// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ThreatSimulation from '../../layers/threats/components/ThreatSimulation.vue'
import type { ThreatSimulation as Simulation } from '../../layers/threats/types'

// The clock is injected through the `now` prop: a fixed instant, never Date.now().
const GENERATED_AT = '2026-12-05T12:00:00Z'
const NOW = Date.parse(GENERATED_AT) + 12 * 60_000

const labels = {
  title: 'Simulated server',
  caption: 'The players are generated and are not real people.',
  playersNow: 'Simulated players now',
  playersPeak: 'Peak in range',
  noCurrentValue: '– no current value',
  ageJustNow: 'as of less than a minute ago',
  ageMinutes: (minutes: number) => `as of ${minutes} min ago`,
  curve: 'Simulated players over the selected range',
  time: 'Time',
  players: 'Players',
  noSample: 'no sample',
  interactionsTitle: 'Interactions with the simulated server',
  interactions: {
    mention: 'Chat mentions of a fake player',
    whisper: 'Private messages to a fake player',
    reply: 'Replies sent by fake players',
    plugins: 'Plugin list requests',
    version: 'Version queries',
    op_command: 'Operator command attempts',
  },
}

const simulation = (overrides: Partial<Simulation> = {}): Simulation => ({
  playersNow: 47,
  playersPeak: 98,
  points: [
    { t: '2026-11-28T12:00:00Z', players: 52 }, { t: '2026-11-28T18:00:00Z', players: 61 },
  ],
  interactions: [
    { key: 'mention', count: 12 },
    { key: 'whisper', count: 3 },
    { key: 'reply', count: 5 },
    { key: 'plugins', count: 9 },
    { key: 'version', count: 14 },
    { key: 'op_command', count: 2 },
  ],
  ...overrides,
})

const mounted = (value: Simulation | null) => mount(ThreatSimulation, {
  props: { simulation: value, generatedAt: GENERATED_AT, now: NOW, locale: 'en', labels },
})

describe('ThreatSimulation section', () => {
  it('renders the heading, the caption, both tiles and the age of the current count', () => {
    const text = mounted(simulation()).text()
    expect(text).toContain('Simulated server')
    expect(text).toContain('The players are generated and are not real people.')
    expect(text).toContain('Simulated players now')
    expect(text).toContain('47')
    expect(text).toContain('Peak in range')
    expect(text).toContain('98')
    expect(text).toContain('as of 12 min ago')
  })

  it('renders the curve as an SVG with an accessible name', () => {
    const svg = mounted(simulation()).find('svg')
    expect(svg.exists()).toBe(true)
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('Simulated players over the selected range')
  })

  it('lists the six interaction counts as text with their numbers', () => {
    const items = mounted(simulation()).findAll('[data-interaction]')
    expect(items).toHaveLength(6)
    expect(items[0]?.text()).toContain('Chat mentions of a fake player')
    expect(items[0]?.text()).toContain('12')
    expect(items[5]?.text()).toContain('Operator command attempts')
    expect(items[5]?.text()).toContain('2')
  })

  it('never says "live" in any rendered text', () => {
    expect(mounted(simulation()).text()).not.toMatch(/live/i)
  })

  it('renders nothing of the section when the simulation is null', () => {
    const wrapper = mounted(null)
    expect(wrapper.find('section').exists()).toBe(false)
    expect(wrapper.find('svg').exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })

  it('shows a dash and "no current value" for a null playersNow, never a zero, and no age label', () => {
    const wrapper = mounted(simulation({ playersNow: null }))
    const tile = wrapper.findAll('li')[0]
    expect(tile?.text()).toContain('– no current value')
    expect(tile?.text()).not.toMatch(/\b0\b/)
    expect(wrapper.text()).not.toContain('as of')
    expect(wrapper.text()).toContain('98')
  })

  it('draws no curve when the list of points is empty, but keeps the caption and tiles', () => {
    const wrapper = mounted(simulation({ points: [] }))
    expect(wrapper.find('svg').exists()).toBe(false)
    expect(wrapper.text()).toContain('The players are generated and are not real people.')
    expect(wrapper.text()).toContain('Simulated players now')
  })

  it('gives one table row per point, and a gap row reads "no sample" with no number', () => {
    const wrapper = mounted(simulation({
      points: [
        { t: '2026-11-28T12:00:00Z', players: 52 },
        { t: '2026-11-28T18:00:00Z', players: null },
        { t: '2026-11-29T00:00:00Z', players: 60 },
      ],
    }))
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(3)
    const gapCells = rows[1]!.findAll('td')
    expect(gapCells[1]?.text()).toBe('no sample')
    expect(rows[2]!.findAll('td')[1]?.text()).toBe('60')
  })
})
