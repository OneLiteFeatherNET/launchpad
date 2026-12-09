// Document types of the Strix threat API (GET /v1/stats, /v1/bots, /v1/bots/{ip},
// /v1/activity). The runtime guards in utils/ check every document against them.

export type ThreatRange = '24h' | '7d' | '30d'

export type BotStage = 'ping' | 'login' | 'chat_or_command' | 'payload'

export type BotSort = 'last_seen' | 'first_seen' | 'sessions'

export type GroupBy = 'asn' | 'country' | 'protocol'

export type GroupSort = 'bots' | 'sessions' | 'last_seen'

/** The kind of a client UUID: derived from the username (offline mode) or the client's own. */
export type ClientUuidKind = 'offline' | 'other'

export type EventKind = 'handshake' | 'login' | 'client_brand' | 'chat' | 'command' | 'payload' | 'disconnect'

export interface ThreatTotals {
  handshakes: number
  statusPings: number
  loginAttempts: number
  commands: number
  chatMessages: number
  payloads: number
  /** null when the store cannot count the sources; shown as "not available". */
  uniqueSources: number | null
}

export interface ThreatSeriesPoint {
  t: string
  statusPings: number
  logins: number
}

export interface ThreatSeries {
  step: string
  points: ThreatSeriesPoint[]
}

export interface ThreatEntry {
  key: string
  count: number
}

/** The six bot reactions to the simulated players, in the order the contract lists them. */
export type SimulationInteractionKey = 'mention' | 'whisper' | 'reply' | 'plugins' | 'version' | 'op_command'

export interface ThreatSimulationPoint {
  t: string
  /** null is a step without a sample: a gap in the curve, not a zero. */
  players: number | null
}

export interface ThreatSimulationInteraction {
  key: SimulationInteractionKey
  count: number
}

/** The honeypot's generated players. Only counts and timestamps: no name, address or session id. */
export interface ThreatSimulation {
  /** null when no sample exists in the last five minutes: "no current value", never zero. */
  playersNow: number | null
  playersPeak: number
  points: ThreatSimulationPoint[]
  interactions: ThreatSimulationInteraction[]
}

export interface ThreatStats {
  generatedAt: string
  range: ThreatRange
  totals: ThreatTotals
  series: ThreatSeries
  topCountries: ThreatEntry[]
  topClientBrands: ThreatEntry[]
  topCommands: ThreatEntry[]
  protocolVersions: ThreatEntry[]
  payloadKinds: ThreatEntry[]
  /** null when the honeypot's simulation is off or Strix does not send it. */
  simulation: ThreatSimulation | null
}

/** One row of the bot list, and the facts of a bot detail. */
export interface BotSummary {
  ip: string
  asn: number | null
  asOrg: string | null
  country: string | null
  firstSeen: string
  lastSeen: string
  sessions: number
  maxStage: BotStage | null
  lastBrand: string | null
  usernames: string[]
  /** Approximate location, rounded by Strix. Absent or null until Strix sends coordinates. */
  lat?: number | null
  lon?: number | null
}

export interface BotList {
  generatedAt: string
  items: BotSummary[]
  nextCursor: string | null
}

export interface BotEvent {
  t: string
  event: EventKind
  command: string | null
  text: string | null
  payloadKind: string | null
  payloadSource: string | null
}

export interface BotSession {
  sessionId: string
  startedAt: string
  endedAt: string | null
  durationMs: number | null
  protocolVersion: string | null
  intent: string | null
  serverAddress: string | null
  username: string | null
  /** The first eight characters of the client UUID, as the API sends them; null when absent. */
  clientUuid: string | null
  clientUuidKind: ClientUuidKind | null
  brand: string | null
  stage: BotStage | null
  events: BotEvent[]
}

export interface BotDetail extends BotSummary {
  generatedAt: string
  recentSessions: BotSession[]
}

export interface ActivityItem {
  sessionId: string
  startedAt: string
  endedAt: string | null
  durationMs: number | null
  protocolVersion: string | null
  intent: string | null
  serverAddress: string | null
  username: string | null
  clientUuid: string | null
  clientUuidKind: ClientUuidKind | null
  brand: string | null
  stage: BotStage | null
  ip: string
  country: string | null
  asn: number | null
  asOrg: string | null
  /** Approximate location; absent or null until Strix sends coordinates. */
  lat?: number | null
  lon?: number | null
}

export interface ActivityFeed {
  generatedAt: string
  items: ActivityItem[]
}

/**
 * One group of the Strix groups document. `key` is the AS number or the country
 * code as text, the protocol version as text, or `unknown`; the identity
 * fields that the grouping does not use are null.
 */
export interface GroupItem {
  key: string
  asn: number | null
  asOrg: string | null
  country: string | null
  protocolVersion: number | null
  bots: number
  sessions: number
  firstSeen: string
  lastSeen: string
  maxStage: BotStage | null
}

export interface GroupDocument {
  generatedAt: string
  by: GroupBy
  items: GroupItem[]
}

/** One point of GET /v1/map?range=24h: a rounded location with its bots and last sighting. */
export interface ThreatMapPoint {
  lat: number
  lon: number
  bots: number
  sessions: number
  lastSeen: string
}

/** The GET /v1/map document. The range is the only one the contract names. */
export interface ThreatMap {
  generatedAt: string
  range: '24h'
  points: ThreatMapPoint[]
}

/**
 * The state of one request. `rejected` means no request was sent, because the
 * input was not valid (a path segment that is not an IP address).
 */
export type RequestOutcome<T> =
  | { kind: 'pending' }
  | { kind: 'success', value: T }
  | { kind: 'failure', reason: 'network' | 'timeout' | 'http' | 'invalid', status?: number }
  | { kind: 'rejected' }
