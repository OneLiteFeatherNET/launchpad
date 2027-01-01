import { fileURLToPath } from 'node:url'
import { defineVitestConfig } from '@nuxt/test-utils/config'

// Two kinds of test live here, and they need different environments:
//
//   *.spec.ts   plain Node — pure functions, config invariants, and checks
//               that read the repository's own files (colour tokens, i18n
//               keys, content frontmatter). No DOM, so they stay fast.
//
//   Component tests that need auto-imports or a Nuxt runtime opt in per file
//   with a docblock comment:
//
//       // @vitest-environment nuxt
//
//   That is the supported mechanism in Vitest 4 — the older
//   `environmentMatchGlobs` config key was removed and is a type error now.
//   Per-file opt-in is also the cheaper default: booting Nuxt costs seconds,
//   and most checks here never need it.
const fixture = (name: string) => fileURLToPath(new URL(`./tests/content/fixtures/content-runtime/${name}.ts`, import.meta.url))

export default defineVitestConfig({
  resolve: {
    // @nuxt/content's runtime imports build-time virtual modules that only exist
    // in a Nitro build; tests/content/database-import-recovery.spec.ts runs the
    // installed runtime against fixtures for them.
    alias: {
      '#content/adapter': fixture('adapter'),
      '#content/local-adapter': fixture('local-adapter'),
      '#content/server-fetch': fixture('server-fetch'),
    },
  },
  test: {
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
    // Transform the installed @nuxt/content runtime so its mocked imports apply.
    server: { deps: { inline: [/\/node_modules\/@nuxt\/content\//] } },
  },
})
