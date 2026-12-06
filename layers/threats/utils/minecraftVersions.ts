/**
 * Minecraft Java Edition protocol numbers and their release names.
 *
 * Source: https://minecraft.wiki/w/Protocol_version (checked at implementation
 * time). A new release needs an entry here; until then its number shows as
 * "Protokoll N" / "protocol N", which is honest. Keep every release name on
 * exactly one protocol number: resolveVersion depends on it.
 */

export interface ProtocolVersion {
  protocol: number
  /** The release range as the wiki lists it, shown next to the number. */
  range: string
  /** Every release name that carries this protocol number, for `version:` tokens. */
  releases: readonly string[]
}

export const VERSIONS: readonly ProtocolVersion[] = [
  {
 protocol: 47, range: '1.8-1.8.9', releases: ['1.8',
'1.8.1',
'1.8.2',
'1.8.3',
'1.8.4',
'1.8.5',
'1.8.6',
'1.8.7',
'1.8.8',
'1.8.9']
},
  { protocol: 340, range: '1.12.2', releases: ['1.12.2'] },
  { protocol: 754, range: '1.16.4-1.16.5', releases: ['1.16.4', '1.16.5'] },
  { protocol: 763, range: '1.20-1.20.1', releases: ['1.20', '1.20.1'] },
  { protocol: 765, range: '1.20.3-1.20.4', releases: ['1.20.3', '1.20.4'] },
  { protocol: 767, range: '1.21-1.21.1', releases: ['1.21', '1.21.1'] },
  { protocol: 769, range: '1.21.4', releases: ['1.21.4'] },
  { protocol: 770, range: '1.21.5', releases: ['1.21.5'] },
  { protocol: 771, range: '1.21.6', releases: ['1.21.6'] },
  { protocol: 772, range: '1.21.7-1.21.8', releases: ['1.21.7', '1.21.8'] },
  { protocol: 773, range: '1.21.9-1.21.10', releases: ['1.21.9', '1.21.10'] },
  { protocol: 774, range: '1.21.11', releases: ['1.21.11'] },
]

/** Protocol -1: the server status ping, sent without a version. */
const STATUS_PING = -1

const STATUS_PING_LABELS = {
  de: 'unbekannt / Status-Ping ohne Version',
  en: 'unknown / status ping without version',
} as const

export type VersionLocale = keyof typeof STATUS_PING_LABELS

/**
 * The text shown for a protocol number: the release range and the number for a
 * known version, the status-ping label for -1, and "Protokoll N" / "protocol N"
 * for a number the table does not hold.
 */
export function protocolLabel(protocol: number, locale: VersionLocale): string {
  if (protocol === STATUS_PING) return `${STATUS_PING_LABELS[locale]} (${protocol})`
  const known = VERSIONS.find(entry => entry.protocol === protocol)
  if (known) return `${known.range} (${protocol})`
  return locale === 'de' ? `Protokoll ${protocol}` : `protocol ${protocol}`
}

/**
 * The protocol number of a release name such as `1.8`, or null when no entry
 * holds the name or more than one does. Null is never guessed.
 */
export function resolveVersion(
  name: string,
  table: readonly ProtocolVersion[] = VERSIONS,
): number | null {
  const matches = table.filter(entry => entry.releases.includes(name))
  return matches.length === 1 ? matches[0]!.protocol : null
}
