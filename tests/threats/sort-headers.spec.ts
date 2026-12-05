import { describe, expect, it } from 'vitest'
import {
  activateHeader,
  ariaSortOf,
  DEFAULT_SORT_STATE,
  SORT_VALUE,
} from '../../layers/threats/utils/sortHeaders'

describe('sort headers', () => {
  it('maps each sortable header to the sort value the API knows', () => {
    expect(SORT_VALUE).toEqual({ lastSeen: 'last_seen', firstSeen: 'first_seen', sessions: 'sessions' })
  })

  it('defaults to last seen, newest first', () => {
    expect(DEFAULT_SORT_STATE).toEqual({ header: 'lastSeen', direction: 'descending' })
  })

  it('marks the active header descending and the other two none', () => {
    const state = DEFAULT_SORT_STATE
    expect(ariaSortOf(state, 'lastSeen')).toBe('descending')
    expect(ariaSortOf(state, 'firstSeen')).toBe('none')
    expect(ariaSortOf(state, 'sessions')).toBe('none')
  })

  it('activating the active header toggles its direction', () => {
    const once = activateHeader(DEFAULT_SORT_STATE, 'lastSeen')
    expect(once).toEqual({ header: 'lastSeen', direction: 'ascending' })
    expect(ariaSortOf(once, 'lastSeen')).toBe('ascending')
    expect(activateHeader(once, 'lastSeen').direction).toBe('descending')
  })

  it('activating another header makes it active, descending, and clears the others', () => {
    const state = activateHeader(DEFAULT_SORT_STATE, 'sessions')
    expect(state).toEqual({ header: 'sessions', direction: 'descending' })
    expect(ariaSortOf(state, 'sessions')).toBe('descending')
    expect(ariaSortOf(state, 'lastSeen')).toBe('none')
    expect(ariaSortOf(state, 'firstSeen')).toBe('none')
  })
})
