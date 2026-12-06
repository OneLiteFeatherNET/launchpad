import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseEventBot } from '../../layers/threats/composables/useLiveStream'
import { repoRoot } from '../helpers/sources'

/**
 * A capture of GET /v1/activity/stream, rewritten to documentation addresses
 * and AS numbers. The parser must accept every `bot` event of the capture and
 * ignore the comment lines (`: ping`) that EventSource never delivers.
 */

const SAMPLE = join(repoRoot, 'tests/threats/stream-samples/activity-stream.txt')

interface SseEvent { name: string, data: string }

function parseSse(text: string): SseEvent[] {
  const events: SseEvent[] = []
  for (const block of text.split(/\n\n+/)) {
    let name = 'message'
    const data: string[] = []
    for (const line of block.split('\n')) {
      if (line === '' || line.startsWith(':')) continue
      const colon = line.indexOf(':')
      const field = colon === -1 ? line : line.slice(0, colon)
      const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '')
      if (field === 'event') name = value
      if (field === 'data') data.push(value)
    }
    if (data.length > 0) events.push({ name, data: data.join('\n') })
  }
  return events
}

const events = parseSse(readFileSync(SAMPLE, 'utf8'))
const botEvents = events.filter(event => event.name === 'bot')

describe('activity stream sample', () => {
  it('holds at least two bot events', () => {
    expect(botEvents.length).toBeGreaterThanOrEqual(2)
  })

  it.each(botEvents.map((event, index) => [index, event.data]))(
    'accepts bot event %i as one bot row',
    (_index, data) => {
      expect(parseEventBot(data), data).not.toBeNull()
    },
  )

  it('uses only documentation addresses and AS numbers', () => {
    for (const event of botEvents) {
      const row = parseEventBot(event.data)!
      expect(row.ip).toMatch(/^(192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)\d+$|^2001:db8:/)
      if (row.asn !== null) expect(row.asn).toBeGreaterThanOrEqual(64496)
      expect(row.asn === null || row.asn <= 64511).toBe(true)
    }
  })

  it('ignores a bot event whose data is not a bot row', () => {
    expect(parseEventBot('{"ip":"not an address"}')).toBeNull()
    expect(parseEventBot('not json')).toBeNull()
  })
})
