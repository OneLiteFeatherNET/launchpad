// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BotTimeline from '../../layers/threats/components/BotTimeline.vue'
import { parseBotDetail } from '../../layers/threats/utils/parseBots'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { repoRoot } from '../helpers/sources'

const detail = parseBotDetail(JSON.parse(readFileSync(join(repoRoot, 'tests/threats/fixtures/bot-login-identity.json'), 'utf8')))
const sessions = (detail?.recentSessions ?? []).map(session => ({ ...session, version: '774' }))

const labels = {
  command: 'Command', text: 'Text', payloadKind: 'Payload kind', version: 'Protocol version',
  noSessions: 'none', noEvents: 'no events', startedAt: 'Started', none: 'not known',
  username: 'Username', emptyName: '(empty)', clientUuid: 'Client UUID',
  kinds: { offline: 'offline UUID matching the username', other: 'own UUID' },
}
const stageLabels = { ping: 'ping', login: 'login', chat_or_command: 'chat or command', payload: 'payload' }
const eventLabels = {
  handshake: 'handshake', login: 'login', client_brand: 'client brand', chat: 'chat',
  command: 'command', payload: 'payload', disconnect: 'disconnect',
}

/** The text of each session's list item, newest first; the events are nested and not counted. */
const sessionHeaders = (wrapper: ReturnType<typeof mountTimeline>): string[] => (
  Array.from((wrapper.element as Element).children, (item: Element) => item.textContent ?? '')
)

const mountTimeline = (locale = 'en', labelOverrides: Partial<typeof labels> = {}) => mount(BotTimeline, {
  props: { sessions, locale, stageLabels, eventLabels, labels: { ...labels, ...labelOverrides } },
})

describe('BotTimeline session identity', () => {
  it('shows the username of each session', () => {
    const wrapper = mountTimeline()
    expect(wrapper.text()).toContain('steve')
    expect(wrapper.text()).toContain('Username')
  })

  it('shows the empty-name marker for an empty username, styled apart from a name', () => {
    const marker = mountTimeline().findAll('span').find(span => span.text() === '(empty)')
    expect(marker).toBeDefined()
    expect(marker!.classes()).toEqual(expect.arrayContaining(['italic', 'text-on-surface-variant']))
  })

  it('shows no username label and no marker for a null username', () => {
    const text = sessionHeaders(mountTimeline())[0]!
    expect(text).not.toContain('Username')
    expect(text).not.toContain('(empty)')
  })

  it('shows the shortened client UUID with its kind label', () => {
    const text = mountTimeline().text()
    expect(text).toContain('1a2b3c4d…')
    expect(text).toContain('offline UUID matching the username')
    expect(text).toContain('own UUID')
  })

  it('shows the kind label in German when the page is German', () => {
    const wrapper = mountTimeline('de', { kinds: { offline: 'Offline-UUID passend zum Namen', other: 'eigene UUID' } })
    expect(wrapper.text()).toContain('Offline-UUID passend zum Namen')
  })

  it('shows no client UUID for a session without one', () => {
    expect(sessionHeaders(mountTimeline())[0]!).not.toContain('…')
  })

  it('never renders a full client UUID', () => {
    expect(mountTimeline().html()).not.toMatch(/[0-9a-f]{9,}/i)
  })
})
