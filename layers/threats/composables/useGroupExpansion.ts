import { shallowRef, useRuntimeConfig, watch } from '#imports'
import type { Ref } from 'vue'
import { createGroupExpansion, type ExpansionState, type GroupExpansion } from '../utils/expansionState'
import { parseBotExpansion } from '../utils/parseBots'
import { REQUEST_TIMEOUT_MS, requestJson } from '../utils/requestJson'
import { groupBotsUrl } from '../utils/urls'

/**
 * The expansions of the group rows of one grouping, by group key. The first
 * opening of a row requests its bots (at most twenty, filtered by the group);
 * later openings reuse them. A key the bot list cannot filter on, such as
 * `unknown`, sends no request. Changing the grouping drops every row, because
 * its keys belong to the other grouping.
 */
export function useGroupExpansion(by: Ref<'asn' | 'country'>) {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  let rows = new Map<string, GroupExpansion>()
  const states = shallowRef<Record<string, ExpansionState>>({})

  const publish = () => {
    states.value = Object.fromEntries([...rows].map(([key, row]) => [key, row.state()]))
  }

  const rowFor = (key: string): GroupExpansion => {
    const existing = rows.get(key)
    if (existing) return existing
    const url = groupBotsUrl(apiBase, by.value, key)
    const row = createGroupExpansion(url === null
      ? null
      : () => requestJson(url, parseBotExpansion, REQUEST_TIMEOUT_MS))
    rows.set(key, row)
    return row
  }

  watch(by, () => {
    rows = new Map()
    publish()
  })

  return {
    states,
    async toggle(key: string) {
      const row = rowFor(key)
      const pending = row.toggle()
      publish()
      await pending
      publish()
    },
    async retry(key: string) {
      const row = rowFor(key)
      const pending = row.retry()
      publish()
      await pending
      publish()
    },
  }
}
