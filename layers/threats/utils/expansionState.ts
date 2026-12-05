import type { BotList, BotSummary, RequestOutcome } from '../types'

export type ExpansionStatus = 'idle' | 'loading' | 'ready' | 'unavailable'

export interface ExpansionState {
  open: boolean
  status: ExpansionStatus
  /** Set after a failed request; false when no request can be made at all. */
  canRetry: boolean
  bots: BotSummary[]
}

/** Sends the bots request of one group. A fake in tests. */
export type ExpansionLoader = () => Promise<RequestOutcome<BotList>>

export interface GroupExpansion {
  state: () => ExpansionState
  /** Opens or collapses the row. The first opening loads the bots; later ones send nothing. */
  toggle: () => Promise<void>
  /** Sends the request again after a failure. */
  retry: () => Promise<void>
}

const CLOSED: ExpansionState = { open: false, status: 'idle', canRetry: true, bots: [] }

/**
 * The expansion of one group row. `load` is null when the group's key admits
 * no filtered request (`unknown`, or a key the bot list cannot filter on): the
 * row is then unavailable and nothing is sent.
 */
export function createGroupExpansion(load: ExpansionLoader | null): GroupExpansion {
  let current: ExpansionState = load === null
    ? { ...CLOSED, status: 'unavailable', canRetry: false }
    : CLOSED

  const publish = (next: ExpansionState) => {
    current = next
  }

  const request = async () => {
    if (load === null) return
    publish({ ...current, status: 'loading' })
    const outcome = await load()
    if (outcome.kind === 'success') {
      publish({ ...current, status: 'ready', bots: outcome.value.items })
      return
    }
    publish({ ...current, status: 'unavailable', canRetry: true })
  }

  return {
    state: () => current,
    async toggle() {
      publish({ ...current, open: !current.open })
      if (current.open && current.status === 'idle') await request()
    },
    async retry() {
      if (current.status !== 'unavailable' || !current.canRetry) return
      await request()
    },
  }
}
