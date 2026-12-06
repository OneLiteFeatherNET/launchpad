/**
 * Minecraft Java Edition protocol numbers and their release names.
 *
 * Source: https://minecraft.wiki/w/Protocol_version, section "Java Edition",
 * checked 2026-12-06. Every Java Edition release from 1.7 to 26.3 is listed,
 * snapshots, pre-releases and release candidates are not. The wiki lists some
 * releases only through a shared protocol cell, so the list was taken from the
 * rowspan-aware table, not from the visible rows. A new release needs an entry
 * here; until then its number shows as "Protokoll N (unbekannt)" / "protocol N
 * (unknown)", which is honest. Keep every release name on exactly one protocol number:
 * resolveVersion depends on it.
 */

export interface ProtocolVersion {
  protocol: number
  /** The release range as the wiki lists it, shown next to the number. */
  range: string
  /** Every release name that carries this protocol number, for `version:` tokens. */
  releases: readonly string[]
}

export const VERSIONS: readonly ProtocolVersion[] = [
  { protocol: 3, range: '1.7-1.7.1', releases: ['1.7', '1.7.1'] },
  {
 protocol: 4, range: '1.7.2-1.7.5', releases: ['1.7.2',
'1.7.3',
'1.7.4',
'1.7.5']
},
  {
 protocol: 5, range: '1.7.6-1.7.10', releases: ['1.7.6',
'1.7.7',
'1.7.8',
'1.7.9',
'1.7.10']
},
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
  { protocol: 107, range: '1.9', releases: ['1.9'] },
  { protocol: 108, range: '1.9.1', releases: ['1.9.1'] },
  { protocol: 109, range: '1.9.2', releases: ['1.9.2'] },
  { protocol: 110, range: '1.9.3-1.9.4', releases: ['1.9.3', '1.9.4'] },
  {
 protocol: 210, range: '1.10-1.10.2', releases: ['1.10',
'1.10.1',
'1.10.2']
},
  { protocol: 315, range: '1.11', releases: ['1.11'] },
  { protocol: 316, range: '1.11.1-1.11.2', releases: ['1.11.1', '1.11.2'] },
  { protocol: 335, range: '1.12', releases: ['1.12'] },
  { protocol: 338, range: '1.12.1', releases: ['1.12.1'] },
  { protocol: 340, range: '1.12.2', releases: ['1.12.2'] },
  { protocol: 393, range: '1.13', releases: ['1.13'] },
  { protocol: 401, range: '1.13.1', releases: ['1.13.1'] },
  { protocol: 404, range: '1.13.2', releases: ['1.13.2'] },
  { protocol: 477, range: '1.14', releases: ['1.14'] },
  { protocol: 480, range: '1.14.1', releases: ['1.14.1'] },
  { protocol: 485, range: '1.14.2', releases: ['1.14.2'] },
  { protocol: 490, range: '1.14.3', releases: ['1.14.3'] },
  { protocol: 498, range: '1.14.4', releases: ['1.14.4'] },
  { protocol: 573, range: '1.15', releases: ['1.15'] },
  { protocol: 575, range: '1.15.1', releases: ['1.15.1'] },
  { protocol: 578, range: '1.15.2', releases: ['1.15.2'] },
  { protocol: 735, range: '1.16', releases: ['1.16'] },
  { protocol: 736, range: '1.16.1', releases: ['1.16.1'] },
  { protocol: 751, range: '1.16.2', releases: ['1.16.2'] },
  { protocol: 753, range: '1.16.3', releases: ['1.16.3'] },
  { protocol: 754, range: '1.16.4-1.16.5', releases: ['1.16.4', '1.16.5'] },
  { protocol: 755, range: '1.17', releases: ['1.17'] },
  { protocol: 756, range: '1.17.1', releases: ['1.17.1'] },
  { protocol: 757, range: '1.18-1.18.1', releases: ['1.18', '1.18.1'] },
  { protocol: 758, range: '1.18.2', releases: ['1.18.2'] },
  { protocol: 759, range: '1.19', releases: ['1.19'] },
  { protocol: 760, range: '1.19.1-1.19.2', releases: ['1.19.1', '1.19.2'] },
  { protocol: 761, range: '1.19.3', releases: ['1.19.3'] },
  { protocol: 762, range: '1.19.4', releases: ['1.19.4'] },
  { protocol: 763, range: '1.20-1.20.1', releases: ['1.20', '1.20.1'] },
  { protocol: 764, range: '1.20.2', releases: ['1.20.2'] },
  { protocol: 765, range: '1.20.3-1.20.4', releases: ['1.20.3', '1.20.4'] },
  { protocol: 766, range: '1.20.5-1.20.6', releases: ['1.20.5', '1.20.6'] },
  { protocol: 767, range: '1.21-1.21.1', releases: ['1.21', '1.21.1'] },
  { protocol: 768, range: '1.21.2-1.21.3', releases: ['1.21.2', '1.21.3'] },
  { protocol: 769, range: '1.21.4', releases: ['1.21.4'] },
  { protocol: 770, range: '1.21.5', releases: ['1.21.5'] },
  { protocol: 771, range: '1.21.6', releases: ['1.21.6'] },
  { protocol: 772, range: '1.21.7-1.21.8', releases: ['1.21.7', '1.21.8'] },
  { protocol: 773, range: '1.21.9-1.21.10', releases: ['1.21.9', '1.21.10'] },
  { protocol: 774, range: '1.21.11', releases: ['1.21.11'] },
  {
 protocol: 775, range: '26.1-26.1.2', releases: ['26.1',
'26.1.1',
'26.1.2']
},
  { protocol: 776, range: '26.2', releases: ['26.2'] },
  { protocol: 777, range: '26.3', releases: ['26.3'] },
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
 * known version, the status-ping label for -1, and "Protokoll N (unbekannt)" /
 * "protocol N (unknown)" for a number the table does not hold.
 */
export function protocolLabel(protocol: number, locale: VersionLocale): string {
  if (protocol === STATUS_PING) return `${STATUS_PING_LABELS[locale]} (${protocol})`
  const known = VERSIONS.find(entry => entry.protocol === protocol)
  if (known) return `${known.range} (${protocol})`
  return locale === 'de' ? `Protokoll ${protocol} (unbekannt)` : `protocol ${protocol} (unknown)`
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
