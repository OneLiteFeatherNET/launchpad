import { describe, expect, it } from 'vitest'
import {
  protocolLabel,
  resolveVersion,
  VERSIONS,
  type ProtocolVersion,
} from '../../layers/threats/utils/minecraftVersions'

describe('protocolLabel', () => {
  it.each([
    [3, '1.7-1.7.1'],
    [4, '1.7.2-1.7.5'],
    [5, '1.7.6-1.7.10'],
    [47, '1.8-1.8.9'],
    [107, '1.9'],
    [110, '1.9.3-1.9.4'],
    [210, '1.10-1.10.2'],
    [315, '1.11'],
    [316, '1.11.1-1.11.2'],
    [335, '1.12'],
    [340, '1.12.2'],
    [393, '1.13'],
    [477, '1.14'],
    [573, '1.15'],
    [735, '1.16'],
    [754, '1.16.4-1.16.5'],
    [763, '1.20-1.20.1'],
    [765, '1.20.3-1.20.4'],
    [767, '1.21-1.21.1'],
    [768, '1.21.2-1.21.3'],
    [769, '1.21.4'],
    [773, '1.21.9-1.21.10'],
    [774, '1.21.11'],
    [775, '26.1-26.1.2'],
    [776, '26.2'],
    [777, '26.3'],
  ])('shows protocol %i with its release range %s', (protocol, range) => {
    expect(protocolLabel(protocol, 'en')).toContain(range)
    expect(protocolLabel(protocol, 'de')).toContain(range)
  })

  it('labels the live protocol 776 as release 26.2, not as an unknown number', () => {
    expect(protocolLabel(776, 'en')).toBe('26.2 (776)')
    expect(protocolLabel(776, 'de')).toBe('26.2 (776)')
  })

  it('shows the protocol number next to its release name', () => {
    expect(protocolLabel(47, 'en')).toContain('47')
  })

  it('labels -1 as the status ping in German', () => {
    expect(protocolLabel(-1, 'de')).toContain('Status-Ping ohne Version')
  })

  it('labels -1 as the status ping in English', () => {
    expect(protocolLabel(-1, 'en')).toContain('status ping without version')
  })

  it('labels an unknown number as "Protokoll 999 (unbekannt)" in German', () => {
    expect(protocolLabel(999, 'de')).toBe('Protokoll 999 (unbekannt)')
  })

  it('labels an unknown number as "protocol 999 (unknown)" in English', () => {
    expect(protocolLabel(999, 'en')).toBe('protocol 999 (unknown)')
  })

  it('never shows an unknown number without its label', () => {
    expect(protocolLabel(12345, 'en')).toMatch(/unknown/)
    expect(protocolLabel(12345, 'de')).toMatch(/unbekannt/)
  })
})

describe('VERSIONS table', () => {
  const releaseNames = (table: readonly ProtocolVersion[]) => table.flatMap(entry => entry.releases)

  it('gives every release name to one protocol number only', () => {
    const names = releaseNames(VERSIONS)
    expect(new Set(names).size, `duplicate release names: ${names.join(', ')}`).toBe(names.length)
  })

  it('lists the known protocol numbers exactly once', () => {
    const numbers = VERSIONS.map(entry => entry.protocol)
    expect(new Set(numbers).size).toBe(numbers.length)
  })

  it('covers every release from 1.7 (protocol 3) to 26.3 (protocol 777) in numeric order', () => {
    const numbers = VERSIONS.map(entry => entry.protocol)
    expect(numbers[0]).toBe(3)
    expect(numbers.at(-1)).toBe(777)
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
  })

  it('states each range with the first and the last release of its protocol number', () => {
    for (const entry of VERSIONS) {
      const first = entry.releases[0]
      const last = entry.releases.at(-1)
      const expected = first === last ? first : `${first}-${last}`
      expect(entry.range, `protocol ${entry.protocol}`).toBe(expected)
    }
  })
})

describe('resolveVersion', () => {
  it('resolves the release name 1.8 to protocol 47', () => {
    expect(resolveVersion('1.8')).toBe(47)
  })

  it('resolves a later point release of a range to its protocol number', () => {
    expect(resolveVersion('1.8.9')).toBe(47)
  })

  it('resolves the release 1.7.2 to protocol 4 and 1.7.10 to protocol 5', () => {
    expect(resolveVersion('1.7.2')).toBe(4)
    expect(resolveVersion('1.7.10')).toBe(5)
  })

  it('resolves the release 26.2 to protocol 776', () => {
    expect(resolveVersion('26.2')).toBe(776)
  })

  it('does not resolve a snapshot or pre-release name', () => {
    expect(resolveVersion('1.12.2-pre2')).toBeNull()
    expect(resolveVersion('26.2-snapshot-1')).toBeNull()
  })

  it('does not resolve an unknown release name', () => {
    expect(resolveVersion('9.9')).toBeNull()
  })

  it('does not resolve a name that two protocol numbers both claim', () => {
    const ambiguous: ProtocolVersion[] = [
      { protocol: 1, range: '2.0', releases: ['2.0'] }, { protocol: 2, range: '2.0-2.1', releases: ['2.0', '2.1'] },
    ]
    expect(resolveVersion('2.0', ambiguous)).toBeNull()
  })
})
