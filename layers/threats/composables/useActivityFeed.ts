import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useRuntimeConfig, watch } from '#imports'
import { useDebounceFn } from '@vueuse/core'
import type { BotSummary } from '../types'
import type { BotListQuery } from '../utils/botListController'
import { botMatchesFilters } from '../utils/botFilterMatch'
import { feedRows } from '../utils/feedRows'
import { mergeStreamBot } from '../utils/streamMerge'
import { parseBotList } from '../utils/parseBots'
import { requestJson } from '../utils/requestJson'
import { FEED_SIZE, activityStreamUrl, botsUrl } from '../utils/urls'
import { browserLiveDeps, useLiveStream } from './useLiveStream'

/** The Strix list endpoints are cached for a minute, so a faster poll only repeats an answer. */
export const FEED_INTERVAL_MS = 60_000

const SEARCH_DEBOUNCE_MS = 300

/**
 * The newest bots by last seen: one row per address, from the bot list's first
 * page. The filters (stage, country, search) narrow the feed; the sort is fixed
 * to last seen. The rows follow the live stream while the page is visible, and
 * are polled every minute when there is no stream. A failed request keeps the
 * rows of the last success.
 */
export function useActivityFeed() {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const filters = reactive<BotListQuery>({ sort: 'last_seen', stage: '', country: '', q: '' })
  const items = shallowRef<BotSummary[] | null>(null)
  const failed = ref(false)
  const updatedAt = ref<string | null>(null)
  const botListeners = new Set<(bot: BotSummary) => void>()

  const live = useLiveStream({
    streamUrl: activityStreamUrl(apiBase),
    intervalMs: FEED_INTERVAL_MS,
    onBot: bot => botListeners.forEach(listener => listener(bot)),
    poll: async () => {
      const url = botsUrl(apiBase, {
        sort: 'last_seen',
        stage: filters.stage,
        country: filters.country,
        q: filters.q,
        limit: FEED_SIZE,
      })
      const outcome = await requestJson(url, parseBotList)
      if (outcome.kind !== 'success') {
        failed.value = true
        throw new Error(`activity feed: ${outcome.kind}`)
      }
      items.value = feedRows(outcome.value)
      failed.value = false
      updatedAt.value = outcome.value.generatedAt
    },
    apply: (bots) => {
      const showsStreamed = (candidate: BotSummary) => botMatchesFilters(filters, candidate)
      items.value = bots.reduce(
        (rows, bot) => mergeStreamBot(rows, bot, showsStreamed, FEED_SIZE),
        items.value ?? [],
      )
    },
    deps: browserLiveDeps(),
  })

  const status = computed<'loading' | 'ready' | 'empty' | 'unavailable'>(() => {
    if (items.value === null) return failed.value ? 'unavailable' : 'loading'
    return items.value.length > 0 ? 'ready' : 'empty'
  })

  // A new stage or country is requested at once; the search text waits briefly.
  const refreshSearch = useDebounceFn(() => live.refresh(), SEARCH_DEBOUNCE_MS)
  watch(() => [filters.stage, filters.country], () => live.refresh())
  watch(() => filters.q, () => { void refreshSearch() })

  onMounted(() => live.start())
  onBeforeUnmount(() => live.stop())

  return {
    items,
    status,
    filters,
    /** Merges the new filter values; the feed is requested again. */
    applyFilters: (next: Partial<BotListQuery>) => { Object.assign(filters, next) },
    /** True while a stage, country or search narrows the feed. */
    filtered: computed(() => filters.stage !== '' || filters.country !== '' || filters.q !== ''),
    /** True when the newest poll failed and the entries shown are older. */
    stale: computed(() => items.value !== null && failed.value),
    /**
     * Subscribes to every bot event of the stream, unfiltered, for the globe. The
     * stream connection is the feed's own; the returned function removes the listener.
     */
    onStreamBot: (listener: (bot: BotSummary) => void) => {
      botListeners.add(listener)
      return () => { botListeners.delete(listener) }
    },
    /** True only while the live stream is connected. */
    live: live.live,
    /** True when the rows are polled because the stream failed or is missing. */
    polling: live.polling,
    updatedAt,
    retry: () => live.refresh(),
  }
}
