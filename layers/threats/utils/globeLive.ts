import type { GlobeLocation } from './globeArcs'

/** A live arc stays on the globe for one minute. */
export const LIVE_ARC_TTL_MS = 60_000
/** The live arcs held at a time; the oldest go first. */
export const LIVE_ARC_CAP = 200

/** A bot row as the stream sends it. The address is only a key here and is never kept in an arc. */
export interface LiveBot {
  ip: string
  lastSeen: string
  lat?: number | null
  lon?: number | null
}

export interface LiveArcTimers {
  set: (callback: () => void, ms: number) => unknown
  clear: (handle: unknown) => void
}

interface Entry extends GlobeLocation {
  key: string
  addedAt: number
}

export interface LiveArcStore {
  /** Adds the live arc of a bot row with coordinates; a repeated row draws nothing new. */
  add: (bot: LiveBot) => void
  /** The live arcs still due now, without their keys. */
  arcs: () => GlobeLocation[]
  /** Stops the expiry timer. */
  dispose: () => void
}

/**
 * The live arcs of the stream. Each arc expires LIVE_ARC_TTL_MS after it was
 * added. One timer runs while arcs exist and is cleared when none remain.
 * `onChange` runs whenever the set changes by expiry.
 */
export function createLiveArcStore(options: {
  now?: () => number
  timers?: LiveArcTimers
  onChange?: () => void
} = {}): LiveArcStore {
  const now = options.now ?? (() => Date.now())
  const timers = options.timers ?? {
    set: (callback, ms) => globalThis.setTimeout(callback, ms),
    clear: handle => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
  }
  let entries: Entry[] = []
  let handle: unknown = null

  const prune = () => {
    const current = now()
    const before = entries.length
    entries = entries.filter(entry => current - entry.addedAt < LIVE_ARC_TTL_MS)
    return entries.length !== before
  }

  const reschedule = () => {
    if (handle !== null) timers.clear(handle)
    handle = null
    if (entries.length === 0) return
    const earliest = Math.min(...entries.map(entry => entry.addedAt))
    const wait = Math.max(0, earliest + LIVE_ARC_TTL_MS - now())
    handle = timers.set(() => {
      handle = null
      if (prune()) options.onChange?.()
      reschedule()
    }, wait)
  }

  return {
    add(bot) {
      if (typeof bot.lat !== 'number' || typeof bot.lon !== 'number') return
      prune()
      const key = `${bot.ip}|${bot.lastSeen}`
      if (entries.some(entry => entry.key === key)) return
      entries.push({ key, lat: bot.lat, lon: bot.lon, bots: 1, addedAt: now() })
      if (entries.length > LIVE_ARC_CAP) entries = entries.slice(-LIVE_ARC_CAP)
      reschedule()
      options.onChange?.()
    },
    arcs() {
      if (prune()) reschedule()
      return entries.map(({ lat, lon, bots }) => ({ lat, lon, bots }))
    },
    dispose() {
      if (handle !== null) timers.clear(handle)
      handle = null
      entries = []
    },
  }
}
