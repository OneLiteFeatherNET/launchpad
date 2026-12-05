export interface PollingTimers {
  set: (callback: () => void, ms: number) => unknown
  clear: (handle: unknown) => void
}

export interface PollingVisibility {
  isVisible: () => boolean
  /** Calls the listener on every change of visibility; returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void
}

export interface PollingClock {
  now: () => number
}

export interface PollingOptions {
  /** One request. It may reject; the poller only records successes. */
  run: () => Promise<unknown>
  intervalMs: number
  timers: PollingTimers
  visibility: PollingVisibility
  clock: PollingClock
}

export interface Polling {
  /** Arms the interval and the visibility listener. Sends nothing by itself. */
  start: () => void
  /** Sends one request now, unless one is already in flight or polling is stopped. */
  refresh: () => void
  stop: () => void
  lastSuccessAt: () => number | null
}

/**
 * Polls while the page is visible. A hidden page sends nothing, and becoming
 * visible again sends one request at once. Requests never overlap, and the
 * timer and the listener are gone after stop(). Everything time-related comes
 * in through `timers`, `visibility` and `clock`, so a test drives it by hand.
 */
export function createPolling(options: PollingOptions): Polling {
  let handle: unknown = null
  let unsubscribe: (() => void) | null = null
  let inFlight = false
  let lastSuccess: number | null = null

  const request = () => {
    if (inFlight || unsubscribe === null) return
    inFlight = true
    options.run().then(
      () => { lastSuccess = options.clock.now() },
      () => {},
    ).finally(() => { inFlight = false })
  }

  return {
    start() {
      if (unsubscribe !== null) return
      unsubscribe = options.visibility.subscribe(() => {
        if (options.visibility.isVisible()) request()
      })
      handle = options.timers.set(() => {
        if (options.visibility.isVisible()) request()
      }, options.intervalMs)
    },
    refresh() {
      if (options.visibility.isVisible()) request()
    },
    stop() {
      if (handle !== null) options.timers.clear(handle)
      handle = null
      unsubscribe?.()
      unsubscribe = null
    },
    lastSuccessAt: () => lastSuccess,
  }
}
