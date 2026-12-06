import { onBeforeUnmount, onMounted, reactive, shallowRef, useRuntimeConfig, watch } from '#imports'
import { useDebounceFn } from '@vueuse/core'
import type { BotListQuery, BotListState } from '../utils/botListController'
import type { BotSummary } from '../types'
import { createBotListController } from '../utils/botListController'
import { botMatchesFilters } from '../utils/botFilterMatch'
import { parseBotList } from '../utils/parseBots'
import { PAGE_SIZE, activityStreamUrl, botsUrl } from '../utils/urls'
import { mergeFirstPage, mergeStreamBot } from '../utils/streamMerge'
import { requestJson } from '../utils/requestJson'
import { FEED_INTERVAL_MS } from './useActivityFeed'
import { browserLiveDeps, useLiveStream } from './useLiveStream'

const SEARCH_DEBOUNCE_MS = 300

/**
 * The bot list: filters, sort and the cursor of "load more". A change of the
 * search text waits briefly, so typing sends one request, not one per key.
 * While the page is visible, new bots arrive through the live stream and are
 * merged into the rows shown; without a stream the first page is polled.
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

  // A streamed bot is shown only in the newest-first order, and only when it fits the filters.
  const showsStreamed = (bot: BotSummary) => filters.sort === 'last_seen' && botMatchesFilters(filters, bot)

  const live = useLiveStream({
    streamUrl: activityStreamUrl(apiBase),
    intervalMs: FEED_INTERVAL_MS,
    poll: async () => {
      const query = { ...filters }
      const outcome = await requestJson(botsUrl(apiBase, { ...query, cursor: null }), parseBotList)
      if (outcome.kind !== 'success') throw new Error(`bot list: ${outcome.kind}`)
      if (JSON.stringify(query) !== JSON.stringify(filters)) return
      const page = outcome.value.items
      controller.patch(rows => mergeFirstPage(rows, page, Math.max(PAGE_SIZE, rows.length)))
    },
    apply: bots => controller.patch(rows => bots.reduce(
      (shown, bot) => mergeStreamBot(shown, bot, showsStreamed, Math.max(PAGE_SIZE, shown.length)),
      rows,
    )),
    deps: browserLiveDeps(),
  })

  onMounted(() => {
    void applyFilters()
    live.start()
  })
  onBeforeUnmount(() => live.stop())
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
    /** True only while the live stream is connected. */
    live: live.live,
    /** True when the rows are polled because the stream failed or is missing. */
    polling: live.polling,
  }
}
