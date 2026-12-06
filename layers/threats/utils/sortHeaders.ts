import type { BotSort } from '../types'

/** The sortable columns of the bot list. The other columns are not sortable. */
export type SortHeader = 'lastSeen' | 'firstSeen' | 'sessions'

export type SortDirection = 'ascending' | 'descending'

export interface SortState {
  header: SortHeader
  direction: SortDirection
}

/** The value each header sends as the `sort` parameter of the bot list. */
export const SORT_VALUE: Record<SortHeader, BotSort> = {
  lastSeen: 'last_seen',
  firstSeen: 'first_seen',
  sessions: 'sessions',
}

/** Last seen, newest first. */
export const DEFAULT_SORT_STATE: SortState = { header: 'lastSeen', direction: 'descending' }

/**
 * The `aria-sort` of one header: the active one carries its direction, the
 * others carry `none`.
 */
export function ariaSortOf(state: SortState, header: SortHeader): SortDirection | 'none' {
  return state.header === header ? state.direction : 'none'
}

/**
 * The state after a header is activated. The active header flips its
 * direction; any other header becomes active, sorted descending.
 */
export function activateHeader(state: SortState, header: SortHeader): SortState {
  if (state.header !== header) return { header, direction: 'descending' }
  return { header, direction: state.direction === 'descending' ? 'ascending' : 'descending' }
}
