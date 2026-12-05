import { shallowRef, useRuntimeConfig } from '#imports'
import type { GroupBy } from '../types'
import { createGroupExpansion, type ExpansionState } from '../utils/expansionState'
import { parseBotExpansion } from '../utils/parseBots'
import { REQUEST_TIMEOUT_MS, requestJson } from '../utils/requestJson'
import { groupBotsUrl } from '../utils/urls'

/**
 * The expansion of one group row. The first opening requests its bots (at most
 * twenty, filtered by the group); later openings reuse them. A key the bot list
 * cannot filter on, such as `unknown`, sends no request.
 */
export function useGroupExpansion(by: GroupBy, key: string) {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const url = by === 'asn' || by === 'country' ? groupBotsUrl(apiBase, by, key) : null
  const load = url === null ? null : () => requestJson(url, parseBotExpansion, REQUEST_TIMEOUT_MS)
  const expansion = createGroupExpansion(load)
  const state = shallowRef<ExpansionState>(expansion.state())
  const sync = () => { state.value = expansion.state() }

  return {
    state,
    async toggle() {
      const pending = expansion.toggle()
      sync()
      await pending
      sync()
    },
    async retry() {
      const pending = expansion.retry()
      sync()
      await pending
      sync()
    },
  }
}
