/**
 * The "show all" link of a group row. It is the only place that turns a group
 * key into a link. A key the bot list cannot filter on (`unknown`, an AS key
 * that is not digits, a country that is not two uppercase letters) yields the
 * unfiltered list, so no key reaches a link unchecked.
 */
export function groupShowAllPath(locale: string, by: 'asn' | 'country', key: string): string {
  const list = `/${locale}/threat-landscape/bots`
  if (by === 'asn' && /^\d+$/.test(key)) return `${list}?asn=${key}`
  if (by === 'country' && /^[A-Z]{2}$/.test(key)) return `${list}?country=${key}`
  return list
}
