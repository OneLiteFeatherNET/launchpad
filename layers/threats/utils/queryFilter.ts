/**
 * The filter a URL query may set on the bot list. Only the two parameters the
 * bot list filters on, and only in the form the API accepts.
 */
export interface QueryFilter {
  asn?: string
  country?: string
}

/** The raw value of each query parameter, as the router holds it. */
export interface RawQuery {
  asn?: unknown
  country?: unknown
}

/**
 * The filter a query value sets. Before the page has mounted it returns the
 * default, so the first render never depends on the URL. Once mounted, an AS
 * number must be digits only and a country two uppercase letters; anything
 * else is ignored and produces no request parameter.
 */
export function queryFilter(query: RawQuery, mounted: boolean): QueryFilter {
  if (!mounted) return {}
  const filter: QueryFilter = {}
  if (typeof query.asn === 'string' && /^\d+$/.test(query.asn)) filter.asn = query.asn
  if (typeof query.country === 'string' && /^[A-Z]{2}$/.test(query.country)) filter.country = query.country
  return filter
}
