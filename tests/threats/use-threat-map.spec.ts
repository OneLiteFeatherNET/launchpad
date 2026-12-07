import { describe, expect, it } from 'vitest'
import { createThreatMapController, MAP_REFRESH_MS } from '../../layers/threats/composables/useThreatMap'
import type { RequestOutcome, ThreatMap } from '../../layers/threats/types'

/** The map controller with injected fetch and timers: no network, no wall clock. */
const map: ThreatMap = {
  generatedAt: '2026-12-06T12:00:00Z',
  range: '24h',
  points: [{ lat: 10.5, lon: 20.5, bots: 1, sessions: 1, lastSeen: '2026-12-06T11:50:00Z' }],
}

function fakeTimers() {
  const pending: Array<() => void> = []
  return {
    timers: {
      set: (callback: () => void) => { pending.push(callback); return pending.length },
      clear: () => { pending.length = 0 },
    },
    tick: () => pending.forEach(callback => callback()),
    count: () => pending.length,
  }
}

describe('createThreatMapController', () => {
  it('requests the map URL with the injected fetch', async () => {
    const urls: string[] = []
    const controller = createThreatMapController({
      url: 'https://api.example.net/v1/map?range=24h',
      fetchMap: async (url) => { urls.push(url); return { kind: 'success', value: map } },
      timers: fakeTimers().timers,
    })
    await controller.refresh()
    expect(urls).toEqual(['https://api.example.net/v1/map?range=24h'])
    expect(controller.outcome().kind).toBe('success')
  })

  it('keeps the last good document after a failure', async () => {
    let answer: RequestOutcome<ThreatMap> = { kind: 'success', value: map }
    const controller = createThreatMapController({
      url: 'u', fetchMap: async () => answer, timers: fakeTimers().timers,
    })
    await controller.refresh()
    answer = { kind: 'failure', reason: 'network' }
    await controller.refresh()
    expect(controller.outcome()).toEqual({ kind: 'success', value: map })
  })

  it('schedules a refresh every five minutes', () => {
    const clock = fakeTimers()
    const controller = createThreatMapController({
      url: 'u', fetchMap: async () => ({ kind: 'success', value: map }), timers: clock.timers,
    })
    controller.start()
    expect(MAP_REFRESH_MS).toBe(5 * 60_000)
    expect(clock.count()).toBe(1)
    controller.stop()
  })
})
