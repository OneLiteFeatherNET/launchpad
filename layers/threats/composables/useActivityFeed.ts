import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useRuntimeConfig } from '#imports'
import type { ActivityItem } from '../types'
import { createPolling } from '../utils/polling'
import { parseActivityFeed } from '../utils/parseBots'
import { requestJson } from '../utils/requestJson'
import { FEED_SIZE, activityUrl } from '../utils/urls'

/** The Strix list endpoints are cached for a minute, so a faster poll only repeats an answer. */
export const FEED_INTERVAL_MS = 60_000

/**
 * The newest sessions across all bots. Polls every minute while the page is
 * visible. A failed poll keeps the entries of the last success.
 */
export function useActivityFeed() {
  const apiBase = String(useRuntimeConfig().public.threatsApiBase)
  const items = shallowRef<ActivityItem[] | null>(null)
  const failed = ref(false)
  const updatedAt = ref<string | null>(null)

  const polling = createPolling({
    run: async () => {
      const outcome = await requestJson(activityUrl(apiBase, FEED_SIZE), parseActivityFeed)
      if (outcome.kind !== 'success') {
        failed.value = true
        throw new Error(`activity feed: ${outcome.kind}`)
      }
      items.value = outcome.value.items
      failed.value = false
      updatedAt.value = outcome.value.generatedAt
    },
    intervalMs: FEED_INTERVAL_MS,
    timers: {
      set: (callback, ms) => window.setInterval(callback, ms),
      clear: handle => window.clearInterval(handle as number),
    },
    visibility: {
      isVisible: () => document.visibilityState === 'visible',
      subscribe(listener) {
        document.addEventListener('visibilitychange', listener)
        return () => document.removeEventListener('visibilitychange', listener)
      },
    },
    clock: { now: () => Date.now() },
  })

  const status = computed<'loading' | 'ready' | 'empty' | 'unavailable'>(() => {
    if (items.value === null) return failed.value ? 'unavailable' : 'loading'
    return items.value.length > 0 ? 'ready' : 'empty'
  })

  onMounted(() => {
    polling.start()
    polling.refresh()
  })
  onBeforeUnmount(() => polling.stop())

  return {
    items,
    status,
    /** True when the newest poll failed and the entries shown are older. */
    stale: computed(() => items.value !== null && failed.value),
    updatedAt,
    retry: () => polling.refresh(),
  }
}
