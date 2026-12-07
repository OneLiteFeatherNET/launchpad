import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repoRoot } from '../helpers/sources'

/**
 * The globe library is loaded only by the client-only canvas, and only through
 * a dynamic import, so no server render or first bundle carries it.
 */
const GLOBE_CANVAS = 'layers/threats/components/GlobeCanvas.client.vue'
// The drawing libraries and the land data: only the canvas may load them.
const GLOBE_PACKAGES = 'd3-geo|topojson-client|world-atlas|globe\\.gl|three'
const SCOPES = ['layers/threats', 'pages/threat-landscape']
// A value import of the library. `import type` is erased at build time and is allowed.
const STATIC_LIBRARY_IMPORT = new RegExp(`^\\s*import\\s(?!type\\s)[^;'"]*from\\s+['"](${GLOBE_PACKAGES})[^'"]*['"]`, 'm')

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesIn(path) : [path]
  })
}

const sources = SCOPES.flatMap(scope => filesIn(join(repoRoot, scope)))
  .filter(path => /\.(vue|ts)$/.test(path))

describe('globe library is lazy', () => {
  it('imports globe.gl and three statically only in the canvas component', () => {
    const offenders = sources.filter((path) => {
      if (relative(repoRoot, path) === GLOBE_CANVAS) return false
      return STATIC_LIBRARY_IMPORT.test(readFileSync(path, 'utf8'))
    })
    expect(offenders.map(path => relative(repoRoot, path))).toEqual([])
  })

  it('loads the drawing packages in the canvas component only through import()', () => {
    const canvas = readFileSync(join(repoRoot, GLOBE_CANVAS), 'utf8')
    expect(canvas).toMatch(/import\(\s*['"]d3-geo['"]\s*\)/)
    expect(canvas).toMatch(/import\(\s*['"]topojson-client['"]\s*\)/)
    expect(canvas).toMatch(/import\(\s*['"]world-atlas\/land-110m\.json['"]\s*\)/)
    expect(canvas).not.toMatch(STATIC_LIBRARY_IMPORT)
  })

  it('uses no v-html in the threat paths', () => {
    for (const path of sources) {
      expect(readFileSync(path, 'utf8'), relative(repoRoot, path)).not.toContain('v-html')
    }
  })
})
