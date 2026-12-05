/** IPv4 in dotted-decimal form, each octet 0 to 255. */
export function isIpv4(value: string): boolean {
  const octets = value.split('.')
  return octets.length === 4
    && octets.every(octet => /^\d{1,3}$/.test(octet) && Number(octet) <= 255)
}

/**
 * IPv6 in any textual form: at most one "::", 1 to 4 hex digits per group, and
 * an optional dotted IPv4 tail. Pure string rules, no DNS and no network.
 */
export function isIpv6(value: string): boolean {
  let text = value
  const tail = /(\d{1,3}(?:\.\d{1,3}){3})$/.exec(text)
  if (tail) {
    if (!isIpv4(tail[1]!)) return false
    text = `${text.slice(0, tail.index)}0:0`
  }
  const halves = text.split('::')
  if (halves.length > 2) return false
  const left = halves[0] === '' ? [] : halves[0]!.split(':')
  const right = halves.length === 2 && halves[1] !== '' ? halves[1]!.split(':') : []
  const groups = [...left, ...right]
  if (!groups.every(group => /^[0-9a-f]{1,4}$/i.test(group))) return false
  return halves.length === 2 ? groups.length <= 7 : groups.length === 8
}

/** Whether `value` is an IPv4 or an IPv6 address. Anything else is not an address. */
export function isIpAddress(value: string): boolean {
  return value.includes(':') ? isIpv6(value) : isIpv4(value)
}
