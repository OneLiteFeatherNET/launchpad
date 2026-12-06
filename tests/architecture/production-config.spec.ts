import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * `$production` is merged over the base config by c12 using @nuxt/kit's
 * `createDefu` merger, and for two arrays that merger **concatenates**:
 * `obj[key] = obj[key].concat(value)`. Repeating a list in `$production` does
 * not override it, it doubles it.
 *
 * Loaded with `NODE_ENV=production` before the change:
 *
 *   schemaOrg.identity.sameAs   6 entries   (3 declared, twice)
 *   schemaOrg.identity.contactPoint  2      (one object, twice)
 *   i18n.locales                4           (de, en, de, en)
 *   image.format                ['avif','webp','avif','webp']
 *
 * The schema.org duplication ships to Google as fact about the organisation.
 * The doubled locale list is the one that could bite hardest — every consumer
 * of `i18n.locales` iterates it, and hreflang generation is one of them.
 *
 * The rule below is therefore about arrays specifically: a list that appears in
 * both blocks is never an override, only ever an append. Scalars are fine —
 * `site.url` and `schemaOrg.identity.url` *should* appear in both, because
 * that is what `$production` is for.
 */

const CONFIG = 'nuxt.config.ts'

/** Top-level `key: [` array literals inside a block, by key path. */
function arrayKeys(block: string): string[] {
  return [...block.matchAll(/^(\s+)([\w'"]+):\s*\[/gm)].map(([, , key]) => key!.replace(/['"]/g, ''))
}

function blocks(): { base: string, production: string } {
  const source = readFileSync(`${repoRoot}/${CONFIG}`, 'utf8')
  const start = source.indexOf('    $production: {')
  expect(start).toBeGreaterThan(0)
  return { base: source.slice(0, start), production: source.slice(start) }
}

describe('production config overrides', () => {
  it('finds both blocks', () => {
    // Without this, an empty production block would satisfy every rule.
    const { base, production } = blocks()
    expect(base.length).toBeGreaterThan(1000)
    expect(production.length).toBeGreaterThan(500)
    expect(arrayKeys(base)).toContain('sameAs')
  })

  it('declares no array that the base config already declares', () => {
    const { base, production } = blocks()
    const inBase = new Set(arrayKeys(base))
    const repeated = [...new Set(arrayKeys(production))]
      .filter((key) => inBase.has(key))
      .sort()

    // Concatenated, not replaced — see the note above.
    expect(repeated).toEqual([])
  })

  it('lists the social profiles in the base sameAs only', () => {
    const { base, production } = blocks()

    for (const url of [
      'https://www.tiktok.com/@onelitefeather.net',
      'https://www.youtube.com/channel/UCfPUI5tvNVWJeJ-t93fdj0g',
      'https://www.instagram.com/onelitefeather/',
      'https://de.linkedin.com/company/onelitefeather-net',
      'https://www.youtube.com/@Onelitefeather_Official',
      'https://linktr.ee/onelitefeather',
      'https://hangar.papermc.io/OneLiteFeather',
      'https://discord.me/onelitefeather'
    ]) {
      expect(base, url).toContain(`'${url}'`)
      expect(production, url).not.toContain(url)
    }
  })

  it('enables the workers cache without sharing it across versions', () => {
    const { production } = blocks()
    const wrangler = production.slice(production.indexOf('wrangler: {'))

    // Hits skip the Worker; the routeRules headers decide what is cached.
    expect(wrangler).toMatch(/cache:\s*\{\s*enabled:\s*true\s*\}/)
    // A deploy must invalidate the cache (design D3): the Worker version stays
    // part of the cache key, so HTML never points at another build's chunks.
    expect(production).not.toContain('cross_version_cache')
  })

  it('places the worker near its D1 database with smart placement', () => {
    const { production } = blocks()
    const wrangler = production.slice(production.indexOf('wrangler: {'))

    expect(wrangler).toMatch(/placement:\s*\{\s*mode:\s*'smart'\s*\}/)
  })

  it('traces every request while keeping workers logs on', () => {
    const { production } = blocks()
    const wrangler = production.slice(production.indexOf('wrangler: {'))

    expect(wrangler).toMatch(/observability:\s*\{\s*enabled:\s*true,/)
    expect(wrangler).toMatch(/traces:\s*\{\s*enabled:\s*true,\s*head_sampling_rate:\s*1\s*\}/)
  })
})

describe('production D1 binding', () => {
  it('points DB at the western-europe database, not the WNAM one', () => {
    const { production } = blocks()
    expect(production, 'database_id must be launchpad-weur').toContain(`database_id: '249ee06a-61d9-4344-8853-1c0b3ac861c2'`)
    expect(production).toContain(`database_name: 'launchpad-weur'`)
    expect(production, 'old WNAM database id must be gone').not.toContain('a92127c1')
  })
})
