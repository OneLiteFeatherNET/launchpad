import { computed, onMounted, ref, shallowRef, useRuntimeConfig, watch } from '#imports'
import type { RequestOutcome, ThreatRange, ThreatStats } from '../types'
import { parseThreatStats } from '../utils/parseThreatStats'
import { requestJson } from '../utils/requestJson'
import { statsUrl } from '../utils/urls'
import { statsViewState } from '../utils/viewState'

/**
 * The overview totals, series and rankings for the selected range. Requested
 * in the browser after mount, so the cached HTML carries no figure (design D1).
 */
export function useThreatStats() {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const range = ref<ThreatRange>('7d')
  const outcome = shallowRef<RequestOutcome<ThreatStats>>({ kind: 'pending' })
  const state = computed(() => statsViewState(outcome.value))
  let generation = 0

  async function load(): Promise<void> {
    const id = ++generation
    outcome.value = { kind: 'pending' }
    const url = statsUrl(apiBase, range.value)
    const next: RequestOutcome<ThreatStats> = url === null
      ? { kind: 'rejected' }
      : await requestJson(url, parseThreatStats)
    if (id === generation) outcome.value = next
  }

  onMounted(load)
  watch(range, () => { void load() })

  return { range, state, retry: load }
}
