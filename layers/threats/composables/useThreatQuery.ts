import { computed, ref, type ComputedRef, type Ref } from 'vue'
import type { BotListQuery } from '../utils/botListController'
import { parseQuery, queryParameters, type ParsedQuery, type QueryToken } from '../utils/parseQuery'

/** The bot list fields the query text sets. */
const FIELDS = ['q',
'country',
'asn',
'stage',
'protocol',
'brand',
'username',
'server'] as const

/** The part of the bot list query the text changed since the last call. */
export type QueryPatch = Partial<BotListQuery>

export interface ThreatQuery {
  text: Ref<string>
  parsed: ComputedRef<ParsedQuery>
  /** Replaces the text. Returns the fields whose value changed. */
  setText: (next: string) => QueryPatch
  /** Removes one token from the text. Returns the fields whose value changed. */
  removeToken: (token: QueryToken) => QueryPatch
}

/**
 * The text of the query field and what it means for the bot list. Chips, errors
 * and the request all read the same parsed tokens. A patch carries only the
 * fields whose value changed, so a country picked in the country field stays
 * when the visitor types free text.
 */
export function useThreatQuery(): ThreatQuery {
  const text = ref('')
  const parsed = computed(() => parseQuery(text.value))
  const applied: Record<string, string> = Object.fromEntries(FIELDS.map(field => [field, '']))

  function changes(): QueryPatch {
    const parameters = queryParameters(parsed.value)
    const patch: Record<string, string> = {}
    for (const field of FIELDS) {
      const value = parameters[field] ?? ''
      if (value !== applied[field]) {
        patch[field] = value
        applied[field] = value
      }
    }
    // The parser only lets a valid stage through, so the stage value fits BotListQuery.
    return patch as QueryPatch
  }

  return {
    text,
    parsed,
    setText(next) {
      text.value = next
      return changes()
    },
    removeToken(token) {
      text.value = parsed.value.parts
        .filter(part => part.start !== token.start)
        .map(part => part.raw)
        .join(' ')
      return changes()
    },
  }
}
