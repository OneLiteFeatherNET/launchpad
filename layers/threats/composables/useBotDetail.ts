import { computed, onMounted, shallowRef, toValue, useRuntimeConfig, watch, type MaybeRefOrGetter } from '#imports'
import type { BotDetail, RequestOutcome } from '../types'
import { parseBotDetail } from '../utils/parseBots'
import { requestJson } from '../utils/requestJson'
import { botUrl } from '../utils/urls'
import { botDetailViewState } from '../utils/viewState'

/**
 * One bot and its recent sessions. A segment that is no IP address is answered
 * as not-found without any request.
 */
export function useBotDetail(address: MaybeRefOrGetter<string>) {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const outcome = shallowRef<RequestOutcome<BotDetail>>({ kind: 'pending' })
  const state = computed(() => botDetailViewState(outcome.value))
  let generation = 0

  async function load(): Promise<void> {
    const id = ++generation
    outcome.value = { kind: 'pending' }
    const url = botUrl(apiBase, toValue(address))
    const next: RequestOutcome<BotDetail> = url === null
      ? { kind: 'rejected' }
      : await requestJson(url, parseBotDetail)
    if (id === generation) outcome.value = next
  }

  onMounted(load)
  watch(() => toValue(address), () => { void load() })

  return { state, retry: load }
}
