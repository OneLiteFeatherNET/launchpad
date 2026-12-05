import { describe, expect, it } from 'vitest'
import { displayText } from '../../layers/threats/utils/displayText'

describe('displayText', () => {
  it('shows a right-to-left override in visible form', () => {
    expect(displayText('evil‮gnp')).toBe('evil[U+202E]gnp')
  })

  it.each(['⁦',
'⁧',
'⁨',
'⁩',
'‪',
'‫',
'‬',
'‭'])('shows the bidirectional control %s in visible form', (control) => {
    expect(displayText(`a${control}b`)).not.toContain(control)
  })

  it('shows C0 controls, DEL and C1 controls in visible form', () => {
    expect(displayText('a\u0000b\u001Bc\u007Fd\u0085e')).toBe('a[U+0000]b[U+001B]c[U+007F]d[U+0085]e')
  })

  it('shows a line break in visible form', () => {
    expect(displayText('line\nnext')).toBe('line[U+000A]next')
  })

  it('leaves ordinary text, emoji and accented letters unchanged', () => {
    const text = 'Stöckchen 🌿 café ß'
    expect(displayText(text)).toBe(text)
  })
})
