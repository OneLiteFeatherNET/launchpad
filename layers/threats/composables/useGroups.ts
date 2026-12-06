import { computed, onMounted, ref, shallowRef, useRuntimeConfig, watch } from '#imports'
import type { GroupBy, GroupDocument, GroupSort, RequestOutcome } from '../types'
import { groupViewState, type GroupViewState } from '../utils/groupViewState'
import { parseGroups } from '../utils/parseGroups'
import { REQUEST_TIMEOUT_MS, requestJson } from '../utils/requestJson'
import { groupsUrl } from '../utils/urls'

/**
 * The groups overview. The grouping and the sort are refs; the document is
 * requested in the browser on mount and again on every change. An answer to a
 * request that has been replaced in the meantime is dropped.
 */
export function useGroups() {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const by = ref<GroupBy>('asn')
  const sort = ref<GroupSort>('bots')
  const outcome = shallowRef<RequestOutcome<GroupDocument>>({ kind: 'pending' })
  let generation = 0

  const load = async () => {
    const id = ++generation
    const grouping = by.value
    const url = groupsUrl(apiBase, { by: grouping, sort: sort.value })
    if (url === null) {
      outcome.value = { kind: 'rejected' }
      return
    }
    outcome.value = { kind: 'pending' }
    const result = await requestJson(url, value => parseGroups(value, grouping), REQUEST_TIMEOUT_MS)
    if (id === generation) outcome.value = result
  }

  onMounted(() => { void load() })
  watch([by, sort], () => { void load() })

  return {
    by,
    sort,
    state: computed<GroupViewState>(() => groupViewState(outcome.value)),
    /** The time the shown document was made; null until a document is shown. */
    generatedAt: computed(() => (outcome.value.kind === 'success' ? outcome.value.value.generatedAt : null)),
    retry: load,
  }
}
