import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

const source = (name: string) => readFileSync(join(repoRoot, 'layers/threats/composables', name), 'utf8')

describe('threat composables fetch in the browser only', () => {
  it.each(['useThreatStats.ts',
'useBotList.ts',
'useBotDetail.ts',
'useActivityFeed.ts'])('%s requests on mount, never during the server render', (name) => {
    const text = source(name)
    expect(text).toMatch(/onMounted\(/)
    expect(text).not.toMatch(/\buseFetch\(/)
    expect(text).not.toMatch(/\buseAsyncData\(/)
  })

  it.each(['useThreatStats.ts',
'useBotList.ts',
'useBotDetail.ts',
'useActivityFeed.ts'])('%s reads no route query and no request state', (name) => {
    const text = source(name)
    expect(text).not.toMatch(/route\.query/)
    expect(text).not.toMatch(/useRequestURL|useRequestEvent|useCookie/)
  })

  it.each(['useThreatStats.ts',
'useBotList.ts',
'useBotDetail.ts',
'useActivityFeed.ts'])('%s validates the response with the guard and the URL builder', (name) => {
    const text = source(name)
    expect(text).toMatch(/requestJson\(/)
    expect(text).toMatch(/from '\.\.\/utils\/urls'|from '\.\.\/utils\/parse/)
  })

  it('the activity feed requests the overview size, not the bot list page size', () => {
    expect(source('useActivityFeed.ts')).toMatch(/botsUrl\(apiBase, \{\s*sort: 'last_seen',[\s\S]*?limit: FEED_SIZE,?\s*\}\)/)
  })

  it('the live rows poll through the live stream, and the statistics do not poll', () => {
    expect(source('useActivityFeed.ts')).toMatch(/useLiveStream\(/)
    expect(source('useThreatStats.ts')).not.toMatch(/createPolling\(|useLiveStream\(/)
  })
})
