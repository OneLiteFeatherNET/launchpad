import type { GroupDocument, GroupItem, RequestOutcome } from '../types'
import { MAX_GROUPS } from './contract'

export type GroupViewState =
  | { kind: 'loading' }
  | { kind: 'ready', groups: GroupItem[], truncated: boolean }
  | { kind: 'empty' }
  | { kind: 'unavailable' }

/**
 * The state of the groups table. Any failure, including an invalid document,
 * is the unavailable state, never a table of zero groups. A document that
 * holds the full limit of groups is marked truncated.
 */
export function groupViewState(outcome: RequestOutcome<GroupDocument>): GroupViewState {
  if (outcome.kind === 'pending') return { kind: 'loading' }
  if (outcome.kind !== 'success') return { kind: 'unavailable' }
  const { items } = outcome.value
  if (items.length === 0) return { kind: 'empty' }
  return { kind: 'ready', groups: items, truncated: items.length >= MAX_GROUPS }
}
