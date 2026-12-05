/**
 * Makes control characters and bidirectional overrides visible before a bot's
 * text is shown. Otherwise a right-to-left override could reorder a row, and a
 * line break could push a username onto the next line of a table.
 */

function isVisibleControl(code: number): boolean {
  return code <= 0x1F
    || (code >= 0x7F && code <= 0x9F)
    || (code >= 0x202A && code <= 0x202E)
    || (code >= 0x2066 && code <= 0x2069)
}

export function displayText(value: string): string {
  let shown = ''
  for (const char of value) {
    const code = char.codePointAt(0)!
    shown += isVisibleControl(code)
      ? `[U+${code.toString(16).toUpperCase().padStart(4, '0')}]`
      : char
  }
  return shown
}
