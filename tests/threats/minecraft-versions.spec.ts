import { describe, expect, it } from 'vitest'
import {
  protocolLabel,
  resolveVersion,
  VERSIONS,
  type ProtocolVersion,
} from '../../layers/threats/utils/minecraftVersions'

describe('protocolLabel', () => {
  it.each([
    [47, '1.8-1.8.9'],
    [340, '1.12.2'],
    [754, '1.16.4-1.16.5'],
    [763, '1.20-1.20.1'],
    [765, '1.20.3-1.20.4'],
    [767, '1.21-1.21.1'],
    [769, '1.21.4'],
    [770, '1.21.5'],
    [771, '1.21.6'],
    [772, '1.21.7-1.21.8'],
    [773, '1.21.9-1.21.10'],
    [774, '1.21.11'],
  ])('shows protocol %i with its release name %s', (protocol, release) => {
    expect(protocolLabel(protocol, 'en')).toContain(release)
    expect(protocolLabel(protocol, 'de')).toContain(release)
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

  it('shows an unknown number as "Protokoll 999" in German without a release name', () => {
    expect(protocolLabel(999, 'de')).toBe('Protokoll 999')
  })

  it('shows an unknown number as "protocol 999" in English without a release name', () => {
    expect(protocolLabel(999, 'en')).toBe('protocol 999')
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
})

describe('resolveVersion', () => {
  it('resolves the release name 1.8 to protocol 47', () => {
    expect(resolveVersion('1.8')).toBe(47)
  })

  it('resolves a later point release of a range to its protocol number', () => {
    expect(resolveVersion('1.8.9')).toBe(47)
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
