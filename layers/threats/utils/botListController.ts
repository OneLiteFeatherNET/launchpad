import type { BotList, BotSort, BotStage, BotSummary, RequestOutcome } from '../types'

export interface BotListQuery {
  sort: BotSort
  stage: BotStage | ''
  country: string
  q: string
  /** Set by the query field; empty or absent means no filter. */
  asn?: string
  protocol?: string
  brand?: string
  username?: string
  server?: string
}

export type BotListStatus = 'loading' | 'ready' | 'empty' | 'unavailable'

export interface BotListState {
  status: BotListStatus
  rows: BotSummary[]
  /** The cursor of the next page, or null when there is none. */
  cursor: string | null
  loadingMore: boolean
}

export type BotListLoader = (
  query: BotListQuery,
  cursor: string | null,
) => Promise<RequestOutcome<BotList>>

export interface BotListController {
  state: () => BotListState
  /** A new filter or sort: the first page replaces the rows. */
  reset: (query: BotListQuery) => Promise<void>
  /** The next page is appended to the rows already shown. */
  loadMore: () => Promise<void>
  /** Changes the rows already shown, e.g. a live row. Requests nothing; ignored while loading. */
  patch: (transform: (rows: BotSummary[]) => BotSummary[]) => void
}

const EMPTY: BotListState = { status: 'loading', rows: [], cursor: null, loadingMore: false }

/**
 * Keeps the rows of the bot list. An answer to a query that has been replaced
 * in the meantime is dropped, so an old page never overwrites a newer one.
 */
export function createBotListController(
  load: BotListLoader,
  onChange: (state: BotListState) => void = () => {},
): BotListController {
  let current: BotListState = EMPTY
  let query: BotListQuery = { sort: 'last_seen', stage: '', country: '', q: '' }
  let generation = 0

  const publish = (next: BotListState) => {
    current = next
    onChange(current)
  }

  return {
    state: () => current,
    async reset(next) {
      query = next
      const id = ++generation
      publish({ ...EMPTY })
      const outcome = await load(next, null)
      if (id !== generation) return
      if (outcome.kind !== 'success') {
        publish({ status: 'unavailable', rows: [], cursor: null, loadingMore: false })
        return
      }
      const rows = outcome.value.items
      publish({
        status: rows.length > 0 ? 'ready' : 'empty',
        rows,
        cursor: outcome.value.nextCursor,
        loadingMore: false,
      })
    },
    patch(transform) {
      if (current.status !== 'ready' && current.status !== 'empty') return
      const rows = transform(current.rows)
      publish({ ...current, status: rows.length > 0 ? 'ready' : 'empty', rows })
    },
    async loadMore() {
      const cursor = current.cursor
      if (cursor === null || current.loadingMore) return
      const id = generation
      publish({ ...current, loadingMore: true })
      const outcome = await load(query, cursor)
      if (id !== generation) return
      if (outcome.kind !== 'success') {
        publish({ ...current, loadingMore: false })
        return
      }
      publish({
        status: 'ready',
        rows: [...current.rows, ...outcome.value.items],
        cursor: outcome.value.nextCursor,
        loadingMore: false,
      })
    },
  }
}
