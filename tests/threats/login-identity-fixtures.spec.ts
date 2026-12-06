import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * The login identity fixture stands in for the Strix `expose-login-identity`
 * contract until that change is live. It must use the contract's session keys
 * only, documentation addresses only, and cover every username shape and every
 * client UUID kind the page has to render.
 */

const FIXTURE = join(repoRoot, 'tests/threats/fixtures/bot-login-identity.json')
const CONTRACT_SESSION_KEYS = [
  'sessionId',
'startedAt',
'endedAt',
'durationMs',
'protocolVersion',
'intent',
  'serverAddress',
'username',
'brand',
'stage',
'clientUuid',
'clientUuidKind',
'events',
]

type Session = {
  username: string | null
  clientUuid: string | null
  clientUuidKind: string | null
  [key: string]: unknown
}

const body = JSON.parse(readFileSync(FIXTURE, 'utf8')) as { ip: string, recentSessions: Session[] }

describe('bot-login-identity fixture', () => {
  it('uses only the session keys of the contract', () => {
    for (const session of body.recentSessions) {
      expect(Object.keys(session).sort()).toEqual([...CONTRACT_SESSION_KEYS].sort())
    }
  })

  it('uses a documentation address', () => {
    expect(body.ip.startsWith('203.0.113.')).toBe(true)
  })

  it('covers a non-empty, an empty and a null username', () => {
    const names = body.recentSessions.map(session => session.username)
    expect(names).toContain('steve')
    expect(names).toContain('')
    expect(names).toContain(null)
  })

  it('covers the offline, other and null client UUID kinds', () => {
    const kinds = body.recentSessions.map(session => session.clientUuidKind)
    expect(kinds).toEqual(expect.arrayContaining(['offline',
'other',
null]))
  })

  it('shortens nothing itself: every client UUID is eight hexadecimal characters or null', () => {
    for (const session of body.recentSessions) {
      if (session.clientUuid !== null) expect(session.clientUuid).toMatch(/^[0-9a-f]{8}$/i)
    }
  })
})
