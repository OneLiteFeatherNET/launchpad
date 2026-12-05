import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { callSpans } from '../helpers/onMounted'
import { collectSourceFiles, relativeToRepo } from '../helpers/sources'

/**
 * The threat pages are cached at the edge by path alone, so a render that reads
 * the query string would be cached for every visitor (see
 * request-independent-render.spec.ts). The one allowed read is the filter of
 * the bot list and of the groups page, taken from the URL after mount: inside
 * an `onMounted` callback and nowhere else.
 *
 * Reads checked: `route.query`, `$route.query`, `useRoute().query` and a
 * destructured `query` from `useRoute()`. A `useRoute()` that reads only the
 * path parameters is not a query read and is not checked here.
 */

const SCOPE_DIRS = ['layers/threats', 'pages/threat-landscape']

const QUERY_READS: RegExp[] = [
  /\broute\.query\b/g,
  /\buseRoute\(\)\s*\.query\b/g,
  /\{[^}]*\bquery\b[^}]*\}\s*=\s*useRoute\(/g,
]

/** Offsets of every query read in `source` that does not sit inside an onMounted call. */
export function unmountedQueryReads(source: string): number[] {
  const mounted = callSpans(source, 'onMounted')
  const offsets: number[] = []
  for (const pattern of QUERY_READS) {
    for (const match of source.matchAll(pattern)) {
      const at = match.index
      const inside = mounted.some(([open, close]) => at > open && at < close)
      if (!inside) offsets.push(at)
    }
  }
  return offsets
}

const SAMPLE = `
<template>
  <p>{{ route.query.asn }}</p>
</template>
<script setup lang="ts">
const route = useRoute()
const initial = route.query.asn
const label = computed(() => route.query.country)
onMounted(() => {
  const filter = route.query.asn
  void filter
})
</script>
`

describe('threat query reads', () => {
  it('finds the threat sources', () => {
    expect(collectSourceFiles(SCOPE_DIRS, ['.vue', '.ts']).length).toBeGreaterThan(20)
  })

  it('detects a query read in a template, a computed and the setup body, but not inside onMounted', () => {
    // Without this the rule could pass by matching nothing at all.
    expect(unmountedQueryReads(SAMPLE)).toHaveLength(3)
  })

  it('reads no route query outside onMounted in the threat layer and the threat pages', () => {
    const violations: string[] = []
    for (const file of collectSourceFiles(SCOPE_DIRS, ['.vue', '.ts'])) {
      const source = readFileSync(file, 'utf8')
      for (const offset of unmountedQueryReads(source)) {
        const line = source.slice(0, offset).split('\n').length
        violations.push(`${relativeToRepo(file)}:${line}`)
      }
    }
    expect(violations).toEqual([])
  })
})
