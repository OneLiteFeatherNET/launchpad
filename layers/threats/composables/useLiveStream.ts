import { ref, type Ref } from 'vue'
import type { BotSummary } from '../types'
import { parseBotSummary } from '../utils/parseBots'
import { createPolling, type PollingClock, type PollingTimers, type PollingVisibility } from '../utils/polling'

export interface EventSourceLike {
  addEventListener: (type: string, listener: (event: { data?: unknown }) => void) => void
  close: () => void
}

export type EventSourceConstructorLike = new (url: string) => EventSourceLike

export interface LiveStreamDeps {
  timers: PollingTimers
  visibility: PollingVisibility
  clock: PollingClock
  /** Runs the callback in the next frame; the bot events of one frame are applied together. */
  frame: (callback: () => void) => void
  /** Null when the browser has no EventSource. */
  eventSource: EventSourceConstructorLike | null
}

export interface LiveStreamOptions {
  streamUrl: string
  intervalMs: number
  /** One request for the rows: the polling fallback, and once each time the stream connects. */
  poll: () => Promise<unknown>
  /** Applies parsed bot events in arrival order. */
  apply: (bots: BotSummary[]) => void
  /** Sees every parsed bot event at once, unfiltered: the globe's arcs. */
  onBot?: (bot: BotSummary) => void
  deps: LiveStreamDeps
}

export interface LiveStream {
  /** True only while the stream is connected. */
  live: Readonly<Ref<boolean>>
  /** True once the stream failed or is missing: the rows are polled instead. */
  polling: Readonly<Ref<boolean>>
  /** Fetches the rows now, while the page is visible. */
  refresh: () => void
  /** Starts the stream, or the polling when there is none. Call it on mount. */
  start: () => void
  stop: () => void
}

/**
 * The live rows of a list: the `bot` events of the stream while the page is
 * visible, and the polling of the threat landscape page when the stream fails
 * or the browser has none. An error never clears the rows; the owner keeps them.
 * Nothing is opened until start(), so the composable is safe to call in setup.
 */
export function useLiveStream(options: LiveStreamOptions): LiveStream {
  const { deps } = options
  const live = ref(false)
  const polling = ref(false)
  const fallback = createPolling({
    run: options.poll,
    intervalMs: options.intervalMs,
    timers: deps.timers,
    visibility: deps.visibility,
    clock: deps.clock,
  })

  let stream: EventSourceLike | null = null
  let unsubscribe: (() => void) | null = null
  let started = false
  let stopped = false
  let pending: BotSummary[] = []
  let frameQueued = false

  const closeStream = () => {
    live.value = false
    const open = stream
    stream = null
    open?.close()
  }

  const switchToPolling = () => {
    closeStream()
    polling.value = true
    fallback.start()
    fallback.refresh()
  }

  /** One request, without a running interval: the stream carries the rest. */
  const fetchOnce = () => {
    fallback.start()
    fallback.refresh()
    fallback.stop()
  }

  const queue = (bot: BotSummary) => {
    pending.push(bot)
    if (frameQueued) return
    frameQueued = true
    deps.frame(() => {
      frameQueued = false
      const batch = pending
      pending = []
      if (!stopped && batch.length > 0) options.apply(batch)
    })
  }

  const openStream = (Source: EventSourceConstructorLike) => {
    const source = new Source(options.streamUrl)
    stream = source
    source.addEventListener('open', () => {
      if (stream === source) live.value = true
    })
    source.addEventListener('bot', (event) => {
      if (stream !== source) return
      const bot = parseEventBot(event.data)
      if (bot === null) return
      options.onBot?.(bot)
      queue(bot)
    })
    source.addEventListener('error', () => {
      if (stream === source) switchToPolling()
    })
    fetchOnce()
  }

  const sync = () => {
    if (stopped) return
    if (!deps.visibility.isVisible()) {
      closeStream()
      return
    }
    if (polling.value || stream !== null || deps.eventSource === null) return
    openStream(deps.eventSource)
  }

  return {
    live,
    polling,
    refresh() {
      if (!started || stopped || !deps.visibility.isVisible()) return
      if (polling.value) fallback.refresh()
      else fetchOnce()
    },
    start() {
      if (started) return
      started = true
      unsubscribe = deps.visibility.subscribe(sync)
      if (deps.eventSource === null) switchToPolling()
      else sync()
    },
    stop() {
      stopped = true
      unsubscribe?.()
      unsubscribe = null
      closeStream()
      fallback.stop()
      pending = []
    },
  }
}

/** A `bot` event carries one bot row as JSON; anything else is dropped. */
export function parseEventBot(data: unknown): BotSummary | null {
  if (typeof data !== 'string') return null
  try {
    return parseBotSummary(JSON.parse(data))
  } catch {
    return null
  }
}

/** The browser's timers, visibility and frames, read lazily so SSR never touches window. */
export function browserLiveDeps(): LiveStreamDeps {
  return {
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
    frame: callback => window.requestAnimationFrame(callback),
    eventSource: typeof EventSource === 'undefined' ? null : EventSource as unknown as EventSourceConstructorLike,
  }
}
