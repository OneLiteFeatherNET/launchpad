import type { QueryErrorReason } from './parseQuery'

// Labels the presentational components of the bot list, the feed and the group
// table receive from their page. The components hold no copy text of their own.

/** The query field: its help text, the chip remove label and the text of each error. */
export interface QueryLabels {
  help: string
  remove: string
  errors: Record<QueryErrorReason, string>
}

/** The bot filters: the bot list and the overview feed use the same labels. */
export interface BotFilterLabels {
  search: string
  stage: string
  anyStage: string
  country: string
  sort: string
  stageNames: Record<string, string>
  sortNames: Record<string, string>
  query: QueryLabels
}

/** The bot table, its narrow list and the overview feed. */
export interface BotTableLabels {
  ip: string
  asOrg: string
  country: string
  firstSeen: string
  lastSeen: string
  sessions: string
  stage: string
  brand: string
  usernames: string
  /** The label of the usernames an address logged in with, "Logins as". */
  loginsAs: string
  /** The marker for a username the bot sent as an empty string. */
  emptyName: string
  open: string
  justNow: string
  none: string
}

/** The group table, its rows, and the bots of a group expansion. */
export interface GroupLabels {
  group: string
  bots: string
  sessions: string
  firstSeen: string
  lastSeen: string
  stage: string
  unknown: string
  unknownNote: string
  expand: string
  loading: string
  unavailable: string
  retry: string
  noBots: string
  showAll: string
  truncated: string
  generatedAt: string
  none: string
  justNow: string
}

/** The grouping toggle: the two groupings the page offers. */
export interface GroupToggleLabels {
  label: string
  asn: string
  country: string
}

/** The facets of the overview and the bot list: section titles come from the facet builder. */
export interface FacetLabels {
  title: string
  description: string
  loading: string
  unavailable: string
  retry: string
  empty: string
}
