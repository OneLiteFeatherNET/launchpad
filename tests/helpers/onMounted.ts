/**
 * Source scanning for the rule that a route query is read only after mount.
 * Finds the argument span of each call `name(...)` in a source text, skipping
 * string literals and comments while matching parentheses.
 */

/** Index pairs [open, close] of the parentheses of every `name(...)` call. */
export function callSpans(source: string, name: string): Array<[number, number]> {
  const spans: Array<[number, number]> = []
  for (const match of source.matchAll(new RegExp(`\\b${name}\\s*\\(`, 'g'))) {
    const open = match.index + match[0].length - 1
    spans.push([open, matchingParen(source, open)])
  }
  return spans
}

/** The source with every `name(...)` call blanked out, line breaks kept so line numbers hold. */
export function blankCalls(source: string, name: string): string {
  const chars = source.split('')
  for (const [start, end] of callSpans(source, name)) {
    for (let index = start; index <= end; index += 1) {
      if (chars[index] !== '\n') chars[index] = ' '
    }
  }
  return chars.join('')
}

function matchingParen(source: string, open: number): number {
  let depth = 0
  let index = open
  while (index < source.length) {
    const char = source[index]
    const next = source[index + 1]
    if (char === '/' && next === '/') {
      const newline = source.indexOf('\n', index)
      index = newline === -1 ? source.length : newline
      continue
    }
    if (char === '/' && next === '*') {
      const close = source.indexOf('*/', index + 2)
      index = close === -1 ? source.length : close + 2
      continue
    }
    if (char === '"' || char === '\'' || char === '`') {
      index = skipString(source, index)
      continue
    }
    if (char === '(') depth += 1
    if (char === ')') {
      depth -= 1
      if (depth === 0) return index
    }
    index += 1
  }
  return source.length
}

function skipString(source: string, start: number): number {
  const quote = source[start]
  let index = start + 1
  while (index < source.length && source[index] !== quote) {
    if (source[index] === '\\') index += 1
    index += 1
  }
  return index + 1
}
