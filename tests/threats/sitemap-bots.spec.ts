import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

const config = readFileSync(join(repoRoot, 'nuxt.config.ts'), 'utf8')

describe('bot detail pages stay out of the index', () => {
  it('excludes the bot detail pages from the sitemap', () => {
    expect(config).toMatch(/exclude:\s*\[[^\]]*'\/\*\/threat-landscape\/bots\/\*'/)
  })

  it.each(['en', 'de'])('gives /%s/threat-landscape/bots/:ip the noindex, follow robots value', (locale) => {
    expect(config).toMatch(new RegExp(`'/${locale}/threat-landscape/bots/:ip':\\s*\\{[^}]*robots:\\s*'noindex, follow'`))
  })

  it('declares the threats API base as a public runtime setting with the production default', () => {
    expect(config).toMatch(/threatsApiBase:\s*'https:\/\/api-lanius\.onelitefeather\.net'/)
  })
})
