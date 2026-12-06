import type { BotStage, GroupDocument, GroupItem, RequestOutcome } from '../types'
import { BOT_STAGES } from './contract'
import { groupViewState, type GroupViewState } from './groupViewState'
import { protocolLabel, type VersionLocale } from './minecraftVersions'
import { parseQuery, type QueryKey } from './parseQuery'

// Facets: the top values of countries, networks and protocol versions, and the
// stages, each a click that adds its token to the query (design D11). A value
// that the query grammar would refuse gets no token, so a click never sends it.

/** The groupings the overview and the bot list fetch. */
export type FacetBy = 'country' | 'asn' | 'protocol'

/** A section of the facets: a fetched grouping, or the fixed stages. */
export type FacetRowsBy = FacetBy | 'stage'

const QUERY_KEY: Record<FacetRowsBy, QueryKey> = {
  country: 'country',
  asn: 'asn',
  protocol: 'protocol',
  stage: 'stage',
}

export interface FacetRow {
  key: string
  /** Our own text: the country code, `AS n`, the release name, the stage name. */
  title: string
  /** The network name of an AS row. Bot-supplied text: shown through BotText. */
  detail: string | null
  /** Bots in the group; null for a stage, which is not counted. */
  bots: number | null
  /** The query token a click adds. Null when the value is not valid: the row is then disabled. */
  token: string | null
}

export interface FacetSection {
  by: FacetRowsBy
  title: string
  state: GroupViewState['kind']
  rows: FacetRow[]
}

export interface FacetSectionLabels {
  locale: VersionLocale
  titles: Record<FacetRowsBy, string>
  unknown: string
  stageNames: Record<BotStage, string>
}

/**
 * The token of one value, or null when the query grammar would refuse it. The
 * check runs the same parser the query field uses, so there is one rule.
 */
export function facetToken(by: FacetRowsBy, key: string): string | null {
  const raw = `${QUERY_KEY[by]}:${key}`
  const parsed = parseQuery(raw)
  return parsed.errors.length === 0 && parsed.tokens.length === 1 ? raw : null
}

/**
 * The query text with one token appended, or null when the token is not valid
 * or its key is already in the query (a repeated key is an error, not a list).
 */
export function appendQueryToken(text: string, token: string): string | null {
  const before = parseQuery(text)
  const next = [text.trim(), token].filter(part => part !== '').join(' ')
  const after = parseQuery(next)
  const added = after.tokens.length === before.tokens.length + 1
    && after.errors.length === before.errors.length
  return added ? next : null
}

function fetchedRow(item: GroupItem, by: FacetBy, labels: FacetSectionLabels): FacetRow {
  const { key } = item
  if (key === 'unknown') return { key, title: labels.unknown, detail: null, bots: item.bots, token: null }
  if (by === 'asn') {
    return { key, title: `AS ${key}`, detail: item.asOrg, bots: item.bots, token: facetToken('asn', key) }
  }
  if (by === 'country') return { key, title: key, detail: null, bots: item.bots, token: facetToken('country', key) }
  return {
    key,
    title: protocolLabel(Number(key), labels.locale),
    detail: null,
    bots: item.bots,
    token: facetToken('protocol', key),
  }
}

function stageRows(labels: FacetSectionLabels): FacetRow[] {
  return BOT_STAGES.map(stage => ({
    key: stage,
    title: labels.stageNames[stage],
    detail: null,
    bots: null,
    token: facetToken('stage', stage),
  }))
}

/**
 * The facet sections in their order: countries, networks, versions and stages.
 * A grouping that failed or is still loading has no rows and says so in its state.
 */
export function buildFacetSections(
  outcomes: Record<FacetBy, RequestOutcome<GroupDocument>>,
  labels: FacetSectionLabels,
): FacetSection[] {
  const fetched = (by: FacetBy): FacetSection => {
    const state = groupViewState(outcomes[by])
    return {
      by,
      title: labels.titles[by],
      state: state.kind,
      rows: state.kind === 'ready' ? state.groups.map(item => fetchedRow(item, by, labels)) : [],
    }
  }
  return [
    fetched('country'),
    fetched('asn'),
    fetched('protocol'),
    { by: 'stage', title: labels.titles.stage, state: 'ready', rows: stageRows(labels) },
  ]
}
