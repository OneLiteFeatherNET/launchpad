import { describe, expect, it } from 'vitest'
import { kindLabel, shortenUuid } from '../../layers/threats/utils/clientIdentity'

// The kind labels are page copy: the test passes the labels of each locale as
// the page does (from i18n), so the pure function holds no copy of its own.
const LABELS = {
  de: { offline: 'Offline-UUID passend zum Namen', other: 'eigene UUID' },
  en: { offline: 'offline UUID matching the username', other: 'own UUID' },
} as const

describe('shortenUuid', () => {
  it('shows the eight characters the API sends, followed by an ellipsis', () => {
    expect(shortenUuid('1a2b3c4d')).toBe('1a2b3c4d…')
  })

  it('never shows more than eight characters', () => {
    expect(shortenUuid('1a2b3c4d9e8f')).toBe('1a2b3c4d…')
  })

  it('gives null for a missing UUID', () => {
    expect(shortenUuid(null)).toBeNull()
  })
})

describe('kindLabel', () => {
  it('labels an offline UUID in German', () => {
    expect(kindLabel('offline', LABELS.de)).toBe('Offline-UUID passend zum Namen')
  })

  it('labels an own UUID in English', () => {
    expect(kindLabel('other', LABELS.en)).toBe('own UUID')
  })

  it('gives null for a missing kind', () => {
    expect(kindLabel(null, LABELS.en)).toBeNull()
  })

  it('gives null for a kind the contract does not name', () => {
    expect(kindLabel('mojang' as never, LABELS.en)).toBeNull()
  })
})
