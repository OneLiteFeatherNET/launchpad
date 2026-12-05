import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blankCalls, callSpans } from '../helpers/onMounted'
import { repoRoot } from '../helpers/sources'

const source = (name: string) => readFileSync(join(repoRoot, 'layers/threats/composables', name), 'utf8')

/** Offsets of every match of `pattern` in `text`. */
const offsetsOf = (text: string, pattern: RegExp) => [...text.matchAll(pattern)]
  .map(match => match.index)

describe('useGroups', () => {
  const text = source('useGroups.ts')

  it('fetches in the browser only: no useFetch or useAsyncData, the request sits in onMounted', () => {
    expect(text).not.toMatch(/\buseFetch\(/)
    expect(text).not.toMatch(/\buseAsyncData\(/)
    const mountedBodies = callSpans(text, 'onMounted').map(([open, close]) => text.slice(open, close)).join('')
    expect(mountedBodies).toMatch(/\bload\(/)
    expect(offsetsOf(text, /\brequestJson\(/g).length).toBeGreaterThan(0)
  })

  it('builds its URL with the groups URL builder', () => {
    expect(text).toMatch(/\bgroupsUrl\(/)
  })

  it('validates the response with the groups guard', () => {
    expect(text).toMatch(/\bparseGroups\b/)
  })

  it('bounds the request with the ten-second timeout', () => {
    expect(text).toMatch(/REQUEST_TIMEOUT_MS|10_000/)
  })

  it('reads no route query and no route outside onMounted', () => {
    expect(blankCalls(text, 'onMounted')).not.toMatch(/route\.query|useRoute/)
  })

})

describe('useGroupExpansion', () => {
  const text = source('useGroupExpansion.ts')

  it('sends the bot expansion request through the group bots URL builder', () => {
    expect(text).toMatch(/\bgroupBotsUrl\(/)
  })

  it('validates the expansion with the bot expansion guard', () => {
    expect(text).toMatch(/\bparseBotExpansion\b/)
  })

  it('wraps the expansion state machine rather than re-implementing it', () => {
    expect(text).toMatch(/\bcreateGroupExpansion\(/)
  })

  it('requests only on the user toggle, never during the server render', () => {
    expect(text).not.toMatch(/\buseFetch\(/)
    expect(text).not.toMatch(/\buseAsyncData\(/)
    expect(text).not.toMatch(/\broute\.query|useRoute/)
  })
})
