import { onMounted, shallowRef, useRuntimeConfig } from '#imports'
import type { GroupDocument, RequestOutcome } from '../types'
import type { FacetBy } from '../utils/facets'
import { parseGroups } from '../utils/parseGroups'
import { REQUEST_TIMEOUT_MS, requestJson } from '../utils/requestJson'
import { groupsUrl, FACET_SIZE } from '../utils/urls'

const FACET_BYS: readonly FacetBy[] = ['country',
'asn',
'protocol']

export type FacetOutcomes = Record<FacetBy, RequestOutcome<GroupDocument>>

/**
 * The top values of the three groupings, fetched in the browser on mount. Each
 * grouping is requested on its own, so one failure leaves the others shown.
 * `retry` asks for one grouping again.
 */
export function useFacets() {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const outcomes = shallowRef<FacetOutcomes>({
    country: { kind: 'pending' },
    asn: { kind: 'pending' },
    protocol: { kind: 'pending' },
  })

  async function retry(by: FacetBy) {
    const url = groupsUrl(apiBase, { by, sort: 'bots', limit: FACET_SIZE })
    if (url === null) {
      outcomes.value = { ...outcomes.value, [by]: { kind: 'rejected' } }
      return
    }
    outcomes.value = { ...outcomes.value, [by]: { kind: 'pending' } }
    const result = await requestJson(url, value => parseGroups(value, by), REQUEST_TIMEOUT_MS)
    outcomes.value = { ...outcomes.value, [by]: result }
  }

  onMounted(() => {
    for (const by of FACET_BYS) void retry(by)
  })

  return { outcomes, retry }
}
