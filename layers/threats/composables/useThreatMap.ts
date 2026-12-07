import { computed, onBeforeUnmount, onMounted, shallowRef, useRuntimeConfig } from '#imports'
import type { RequestOutcome, ThreatMap } from '../types'
import { globeMapState, type GlobeMapState } from '../utils/globeState'
import { parseThreatMap } from '../utils/parseMap'
import { requestJson } from '../utils/requestJson'
import { threatMapUrl } from '../utils/urls'

/** The map is refreshed every five minutes while the page is visible. */
export const MAP_REFRESH_MS = 5 * 60_000

export interface MapTimers {
  set: (callback: () => void, ms: number) => unknown
  clear: (handle: unknown) => void
}

/**
 * The map request with its refresh, free of Vue and of the network. A failure
 * keeps the last good document; a 404 clears it (the endpoint is not deployed).
 */
export function createThreatMapController(options: {
  url: string
  fetchMap: (url: string) => Promise<RequestOutcome<ThreatMap>>
  timers: MapTimers
  isVisible?: () => boolean
  /** Runs after every request, with the outcome already updated. */
  onChange?: () => void
}) {
  let current: RequestOutcome<ThreatMap> = { kind: 'pending' }
  let lastGood: ThreatMap | null = null
  let handle: unknown = null
  let running = false

  const refresh = async (): Promise<void> => {
    if (running) return
    running = true
    try {
      const next = await options.fetchMap(options.url)
      if (next.kind === 'success') {
        lastGood = next.value
        current = next
      } else if (next.kind === 'failure' && next.status === 404) {
        lastGood = null
        current = next
      } else {
        current = lastGood ? { kind: 'success', value: lastGood } : next
      }
      options.onChange?.()
    } finally {
      running = false
    }
  }

  const arm = () => {
    handle = options.timers.set(() => {
      handle = null
      if (options.isVisible?.() ?? true) void refresh().finally(arm)
      else arm()
    }, MAP_REFRESH_MS)
  }

  return {
    refresh,
    outcome: () => current,
    start() {
      void refresh()
      arm()
    },
    stop() {
      if (handle !== null) options.timers.clear(handle)
      handle = null
    },
  }
}

/** The 24-hour map of source locations, requested in the browser after mount. */
export function useThreatMap() {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const outcome = shallowRef<RequestOutcome<ThreatMap>>({ kind: 'pending' })
  const controller = createThreatMapController({
    url: threatMapUrl(apiBase),
    fetchMap: url => requestJson(url, parseThreatMap),
    timers: {
      set: (callback, ms) => window.setInterval(callback, ms),
      clear: handle => window.clearInterval(handle as number),
    },
    isVisible: () => document.visibilityState === 'visible',
    onChange: () => { outcome.value = controller.outcome() },
  })
  const state = computed<GlobeMapState>(() => globeMapState(outcome.value))
  const points = computed(() => (outcome.value.kind === 'success' ? outcome.value.value.points : []))

  onMounted(() => controller.start())
  onBeforeUnmount(() => controller.stop())

  return { state, points, retry: () => controller.refresh() }
}
