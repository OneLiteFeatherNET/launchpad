import { onMounted, reactive, shallowRef, useRuntimeConfig, watch } from '#imports'
import { useDebounceFn } from '@vueuse/core'
import type { BotListQuery, BotListState } from '../utils/botListController'
import { createBotListController } from '../utils/botListController'
import { parseBotList } from '../utils/parseBots'
import { requestJson } from '../utils/requestJson'
import { botsUrl } from '../utils/urls'

const SEARCH_DEBOUNCE_MS = 300

/**
 * The bot list: filters, sort and the cursor of "load more". A change of the
 * search text waits briefly, so typing sends one request, not one per key.
 */
export function useBotList() {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const filters = reactive<BotListQuery>({ sort: 'last_seen', stage: '', country: '', q: '' })
  const state = shallowRef<BotListState>({ status: 'loading', rows: [], cursor: null, loadingMore: false })

  const controller = createBotListController(
    (query, cursor) => requestJson(botsUrl(apiBase, { ...query, cursor }), parseBotList),
    (next) => { state.value = next },
  )

  const applyFilters = () => controller.reset({ ...filters })
  const applySearch = useDebounceFn(applyFilters, SEARCH_DEBOUNCE_MS)

  onMounted(() => { void applyFilters() })
  watch(() => [filters.sort,
filters.stage,
filters.country], () => { void applyFilters() })
  watch(() => [filters.q,
filters.asn,
filters.protocol,
filters.brand,
filters.username,
filters.server].join('\u0000'), () => { void applySearch() })

  return {
    filters,
    state,
    loadMore: () => controller.loadMore(),
    retry: applyFilters,
  }
}
