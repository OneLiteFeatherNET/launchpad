# Repository Guidelines

## Project Structure & Module Organization
- `layers/<domain>/`: one Nuxt layer per domain — `base`, `content-core`,
  `blog`, `community-poi`, `community`, `about`, `events`, `projects`, `team`, `home`, `sponsoring`,
  `opencollective`, `navigation`, `footer`, `consent`, `season`, `threats`. Each holds its own `components/`, `composables/`,
  `utils/`, `types.ts` and an `index.ts` that is its public surface.
- `pages/`, `layouts/`, `app.vue`: the orchestrator. These know every layer and
  are the only place allowed to combine two domains.
- `content/`, `content.config.ts`: markdown and data for `@nuxt/content`,
  deliberately kept at the root — collections are generated across locales.
- `server/`: Nitro routes not owned by a domain.
- `tests/`: mirrors the tree; `tests/architecture/` holds the rules below.

### The dependency rule
Domains do not import from each other. Both `base` and `content-core` are
available to everyone; `content-core` may use `base`; `base` uses nothing. Only
`content-core` names `@nuxt/content`.

Nuxt enforces none of this — layers auto-import each other freely — so
`tests/architecture/module-boundaries.spec.ts` is the enforcement. A red
assertion there means the architecture broke, not that the test needs relaxing.

Layer names produce no auto-import prefix: `layers/team/components/Card.vue` is
`<Card>`, so two layers cannot define the same component name.
`tests/architecture/layer-name-collisions.spec.ts` catches that, because Nuxt
resolves such a collision silently by priority.

### A layer's `index.ts` may only export values it can afford in the client bundle
A value export from `layers/content-core/index.ts` that transitively imports
`utils/content/collections.ts` breaks the client build: Rollup's `impound`
plugin refuses it, because `collections.ts` imports `defineCollection` from
`@nuxt/content`. `export type` is always safe — type-only exports are erased —
but a real value export pulls in everything its module graph touches. This is
why `locales` is re-exported from `utils/content/locales.ts` rather than
`utils/content/collections.ts`, even though both define it (see the comment in
`layers/content-core/index.ts`). Nothing structurally prevents this from
happening again to a different export; verify with `nuxi build` whenever a
layer's `index.ts` gains a new value export.

### Nitro does not resolve `#layers/<name>` value imports
`#layers/<name>` works for `import type` inside `server/`, but a value import
through it fails to build — confirmed by building `server/api/__sitemap__/team.ts`
against `#layers/content-core`. That is why the sitemap route for team members
stays at the repository root, importing its types from `#layers/team/types`
and `~/layers/content-core/utils/content/locales` directly for the runtime
value, instead of living inside the `team` layer. The `locales` import is a
registered, named exception in `tests/architecture/module-boundaries.spec.ts`
— not a pattern to repeat without checking a real build first.

### Types cross a layer boundary through `#layers/<name>/types`
Every layer's `types.ts` is its type-only entry point. Import it with
`import type` from server code and from another layer's `types*.ts` — never
the barrel `#layers/<name>`. Even as `import type`, a barrel loads every
composable it re-exports into the importer's type program, and in Nitro's
program the app's auto-imports do not exist: two `import type` lines from
barrels once put 78 errors into the server check. A `types*.ts` file itself
imports only with `import type`; literal constants it derives types from
(`EVENT_PHASES`) may stay in it. `module-boundaries.spec.ts` enforces all of
this. App code (composables, components, pages) keeps using the barrel.

`pnpm typecheck` runs `vue-tsc -b --noEmit` over the four projects Nuxt
generates (`app`, `server`, `shared`, `node`); the root `tsconfig.json` only
references them. Do not add `compilerOptions` there — they would not reach the
referenced projects.

## Build, Test, and Development Commands
- Install dependencies: `pnpm install`
- Local dev server: `pnpm dev`
- Production build: `pnpm build`
- Static generation: `pnpm generate`
- Preview production build: `pnpm preview`
- Serve the production build in workerd (after `NODE_ENV=production pnpm build`): `pnpm preview:prod` (port 8787)
- Concurrency check against it (or `--base https://onelitefeather.net --concurrency 5 --requests 100`): `node scripts/concurrency-check.mjs`
- SEO and cache-header checks against it: `pnpm seo:check -- --base http://localhost:8787 --no-mock`, `node scripts/cache-check.mjs`
- Lint: `pnpm lint` (check) / `pnpm lint:fix` (autofix)

## Coding Style & Naming Conventions
- Use Vue 3 Composition API with `<script setup lang="ts">` in SFCs.
- Prefer TypeScript in `composables/`, `utils/`, and server code.
- Components are `PascalCase.vue`; pages follow route-oriented names (e.g. `imprint.vue`).
- Use 2-space indentation and keep templates focused; reuse shared components where possible.
- Let ESLint (via `eslint.config.mjs` and Nuxt defaults) guide formatting and imports.

## UI primitives (Material Design 3)

The site's design system is Material Design 3, built as Tailwind tokens and
own components — no component library. Details: skill `tailwind-design`.

- **Build controls from `layers/base`**: `M3Button`, `M3IconButton`,
  `M3Chip`, `M3Card` + `M3CardLink`, `M3Divider`, `M3LinearProgress`. A
  clickable card has exactly one link, stretched over it (`M3CardLink`).
- **Colour, shape, type and state come from props and tokens**: MD3 roles
  (`bg-surface-container-high`, `text-on-surface-variant`), `rounded-medium`,
  `shadow-elevation-1`, `text-title-large`. Callers add layout classes only.
- **No raw colours, no `dark:` colour variants**: every role is a
  `light-dark()` pair and switches schemes by itself.
  `tests/design-system/md3-governance.spec.ts` rejects palette colours,
  white/black, bracketed colours, off-scale radii and shadows, and
  hand-styled buttons outside `layers/base`. A deliberate raw button goes into
  its `BUTTON_EXCEPTIONS` with a reason.
- **Colour roles are generated**: change the core colours in
  `scripts/md3-tokens.mjs` and run it; never hand-edit the block between the
  `md3:generated` markers in `assets/css/tailwind.css`.
- **Share class lists per domain** in that layer's `utils/`
  (e.g. `layers/community-poi/utils/poiCalloutClasses.ts`); domain-free
  building blocks belong in `layers/base`.

## Testing Guidelines
- There is a Vitest suite under `tests/`, run in CI via `pnpm test`; `tests/architecture/` enforces the layer rules above.
- When adding tests, prefer Vitest for unit/component tests with filenames like `*.spec.ts`.
- Co-locate small tests with source files or under a `tests/` directory.
- Add at least smoke tests for new features and critical utilities.

## Commit & Pull Request Guidelines
- Every commit message and every pull request title follows Conventional
  Commits: `type(scope): imperative summary`, lower case, no trailing period
  (e.g. `feat(team): add team page`, `fix(ci): pin node version`). Allowed
  types are exactly those in `release-please-config.json`: `feat`, `fix`,
  `perf`, `refactor`, `revert`, `docs`, `ci` (shown in the changelog) and
  `build`, `test`, `style`, `chore` (hidden). A breaking change gets `!` after
  the scope plus a `BREAKING CHANGE:` footer. Pull requests are squash-merged,
  so the PR title becomes the commit on `main` that release-please reads — it
  must itself be a valid Conventional Commit.
- Group related changes into single commits; avoid mixing refactors and features.
- PRs should include: a concise summary, rationale, screenshots for UI changes, and links to relevant issues.
- Ensure `pnpm build` (and any tests you add) pass locally before opening a PR.

## Agent-Specific Instructions
- Prefer minimal, focused diffs aligned with existing Nuxt patterns.
- `@nuxt/content` 3.17.1 is patched (`patches/`, `pnpm-workspace.yaml`) so an interrupted database import is redone instead of leaving a ready row without its table. Drop the patch once upstream nuxt/content#3881 ships.
- A failed content query answers 503, never an empty 200: `useContentRepository` wraps the server adapter, `failWhenMissing` and `plugins/content-unavailable.server.ts` map it. Keep that rule for new content reads.
- For neue Features zuerst Domain-Typen unter `types/` und Composables unter `composables/` anlegen, dann Sections/UI-Komponenten bauen und die Seite nur noch daraus zusammensetzen.
- Do not introduce new dependencies or configuration presets without clear justification.
- Respect the existing directory structure; extend rather than rearrange where possible.
- **Never create a file under `app/`.** `srcDir` is auto-detected; this repo
  keeps its sources at the root (no `app/` directory exists, no `srcDir`
  override in `nuxt.config.ts`). One non-exempt file under `app/` flips
  `srcDir` and silently unmounts every route and auto-import with no error.
  Only `spa-loading-template.html` and `router.options.*` are exempt. Do not
  run `npx codemod nuxt/4/file-structure`.
- **Nitro cannot reliably reach app code.** Every existing `server/**` import
  from `~/...` in this repo is `import type` only — nothing imports a runtime
  value from `~/utils`, `~/composables` or `~/types` across the boundary.
  Code needed on both sides belongs in `shared/utils` or `shared/types`, and
  those two directories only: they are the ones Nuxt auto-imports on **both**
  sides, and `#shared` is a real alias to them.
  - **The compiler now enforces this.** `server/` is type-checked in its own
    project, without the app's auto-imports or DOM globals, so calling
    `useI18n()` or touching `window` there is a type error. Layer types reach
    `server/` only through `#layers/<name>/types` (see "Types cross a layer
    boundary" above).
  - **They are scanned top level only.** Nuxt globs them as `*.{ts,js,…}`,
    never `**/*`, so `shared/utils/blogRelease.ts` is auto-imported and
    `shared/utils/content/blogRelease.ts` is not — on either side, with no
    error. This repo's own convention nests (`utils/content/*`); do not carry
    that habit into `shared/`.
  - Nuxt's import protection for `shared/` blocks `#app`, `#build`, `#server`
    and `server/{api,routes,middleware,plugins}/` — not `vue` or `h3`. Keeping
    Vue and H3 out is still the right instinct for genuinely shared code, but
    nothing enforces it; don't expect a build error.
  - Do not add a cross-boundary runtime import via `~/utils/...` re-exports as
    a shortcut.
  - First real use: `shared/utils/eventPhase.ts` and `eventRoutes.ts` hold the
    event visibility rule that both the `events` pages and the Nitro sitemap
    source `server/api/__sitemap__/events.ts` apply — verified by `nuxi build`
    that Nitro auto-imports them. Code outside `server/` may also import them
    explicitly through `#shared/utils/...`, which Vitest resolves as well.

## Knowledge Skills (`.claude/skills/`)

These ship with the repo so every CLI, web and CI session gets the same
standards. Each skill is a short `SKILL.md` plus `references/` files loaded
only when needed. They carry the framework behaviour that is easy to get
wrong here — not general Nuxt or Tailwind documentation.

- **`nuxt-seo`** — canonical and hreflang ownership, i18n locale objects,
  module version floors, site URL resolution, Schema.org, robots, sitemap
  sources, OG images. Read it before touching `nuxt.config.ts`'s `i18n`,
  `site`, `sitemap`, `robots`, `schemaOrg` or `ogImage` blocks, or any SEO
  composable.
- **`nuxt-content-cms`** — collections, zod schemas as SQL column
  definitions, the `ContentRepository` boundary, derived `path` values,
  Prose overrides. Read it before editing `content.config.ts`, a content
  file, or a content query.
- **`tailwind-design`** — the Material Design 3 token contract (generated
  colour roles, type/shape/elevation scales, `state-layer`/`focus-ring`),
  the M3* primitives, the governance tests, dark mode, where custom CSS
  belongs. Read it before adding utility classes, tokens or UI controls.

Preserved from the previous skill set: source maps are never published to
production, and the Lighthouse `valid-source-maps` audit is an accepted
trade-off. Accessibility is checked in CI by the Lighthouse accessibility gate
(error, minScore 0.9) and by `eslint-plugin-vuejs-accessibility` via the quality
ratchet — note that the ratchet only blocks *new* violations, it does not
enforce a clean tree (see below). The `best-practices` gate is `warn`
(minScore 0.9) and the suite runs the desktop preset only — mobile performance
is the known weak spot; check it manually.

## Quality gate

`ci.yml` runs two jobs on every pull request: a production build (hard gate) and
a quality ratchet. The ratchet (`scripts/quality-gate.mjs`) compares ESLint and
TypeScript error counts against `quality-baseline.json` and fails only when a
count **rises**. The repository carries a backlog that accumulated while nothing
measured it, so blocking on the absolute number would stall every pull request.

- `pnpm quality` — check against the baseline
- `pnpm quality:update` — lower the baseline after fixing something; commit the result
- `pnpm typecheck` — the raw `vue-tsc` run

Never raise a baseline number to make a change pass. Fix the errors, or explain
in the pull request why the rise is unavoidable.

### Seasonal skins
The `season` layer decides on the server which calendar season is in effect
(Berlin time; windows do not overlap):

- `spring`: 20 March – 20 April
- `halloween`: 20 October – 2 November
- `winter`: 1 – 26 December
- `new-year`: 27 December – 6 January (wraps the year end)

`app.vue` sets `data-season` on `<html>`, and `assets/css/seasons.css` —
generated by `scripts/md3-tokens.mjs`, never hand-edited — recolours every
role token. Preview any time with `?season=<id>` (e.g. `?season=winter`);
`NUXT_PUBLIC_SEASON=none` is the production kill switch that needs no
deploy. Details: `tailwind-design` skill, section "Seasons".

When adding a skill, place it under `.claude/skills/` and list it here.

## Caching and SEO signals

Pages are built to be served from Cloudflare's Workers Cache (enabled
separately, see the `edge-caching-and-seo` OpenSpec change). Caching is
steered by response headers alone:

- **`routeRules` in `nuxt.config.ts` hold the table.** `/en/**` and `/de/**`
  are cacheable for an hour by default; static pages (blog articles, team,
  about, projects, community-poi, join, survival-rules, bluemap, legal pages)
  for a day, and the blog list and author pages stay at an hour because
  scheduled posts appear there. Opt-in per route, so a new page starts short.
  Headers come via `cloudflare-cdn-cache-control`,
  which Cloudflare strips before the browser; browsers get
  `max-age=0, must-revalidate`. `/`, `/ingest/**`, `/__nuxt_content/**` and
  `/api/**` are `no-store`. Never put `s-maxage` or `must-revalidate` into the
  edge directive — either switches off stale-while-revalidate — and never add
  Nitro `swr`/`cache` rules on top: Nitro's cache replays `Set-Cookie` to every
  visitor. `tests/architecture/edge-cache-rules.spec.ts` holds the table.
- **Honeypot data is fetched in the browser.** The threat landscape pages
  (`layers/threats`, `pages/threat-landscape/`) request the Strix API after mount,
  so the cached HTML carries no figure, address or bot text. Bot-supplied text is
  rendered only through `BotText`, and `v-html` is an error in those paths.
  The groups page fetches its groups in the browser too, and a `route.query`
  read in those pages is allowed only inside `onMounted`, where the bot list and
  the groups page apply their `asn` and `country` filters.
- **A cached page is shared by everyone who requests that path.** No render
  may read `route.query`, cookies or request headers
  (`tests/architecture/request-independent-render.spec.ts`), and cacheable
  responses carry no `Set-Cookie` (`server/plugins/strip-cacheable-cookies.ts`).
  A feature that needs per-request input belongs on the client or behind an
  uncached endpoint.
- **Errors are never cached or indexed.** `server/plugins/error-response-headers.ts`
  sets `no-store` and `X-Robots-Tag: noindex` on every status >= 400; without
  it Workers Cache keeps a 404 for three minutes.
- **A deploy empties the cache** — the Worker version is part of the key, so
  cached HTML never points at chunks of another build.

SEO emitters, so nothing is written twice:

- `<html lang/dir>`, canonical, hreflang and `og:locale` come from
  `@nuxtjs/i18n` in `experimental.strictSeo` mode. Pages with translated slugs
  publish them through `useSetI18nParams`; a locale without params gets no
  link. `useLocaleHead` is not allowed in this mode. `error.vue` removes
  canonical/hreflang in Unhead's `tags:resolve` hook.
- Title, description, OG/Twitter and the page's WebPage node come from
  `usePageSeo` (`useArticleSeo` for articles). `useSeoMeta` takes an object of
  getters — `@unhead/vue` v3 silently ignores a function. The page type goes
  through `defineWebPage`, never a raw `{ '@type': … }` object, which becomes a
  second node.
- Sitemap entries for blog and POI are shaped in `content.config.ts`
  (`filter`/`onUrl`). Those functions are serialised and run in an empty scope
  per sitemap request: they must not reference anything outside their own
  body (`tests/seo/sitemap-content-hooks.spec.ts` evaluates them that way).
  Translation links live in front-matter `alternates`, held symmetric by
  `tests/content/translation-alternates.spec.ts`.
- `nuxt-schema-org` runs unpatched (7.0.1).
- `@nuxtjs/seo` 6 bundles `nuxt-ai-ready` and `nuxt-skew-protection`; both are
  disabled in `nuxt.config.ts` (`aiReady: false`, `skewProtection: false`).

`seo.yml` runs `seo:check`, `cache-check` and Lighthouse against the
production build (`pnpm preview:prod`). After enabling Workers Cache, verify
hits against production with
`node scripts/cache-check.mjs --base https://onelitefeather.net --expect-hits`.

## Deploy

Cloudflare Workers Builds deploys the `launchpad` Worker. Its configuration
lives in the dashboard, not in this repository, so this is the record of what
it must be:

- **The D1 database `launchpad-weur` lives in WEUR on purpose** — the earlier
  WNAM primary cost ~190 ms per query from Europe. @nuxt/content refills an
  empty database from the build's dumps on first query.

- **Production branch `main`, deploy command `npx wrangler deploy`.** A check
  run on a `main` commit that reports a "Preview Alias URL" means `main` is
  being treated as a preview branch: the build succeeds, a version is
  uploaded, and nothing reaches onelitefeather.net. That happened in September
  2026 — production kept serving Vue 3.5.42 while `main` had long moved on.
  Confirm a deploy by checking the Vue version in the entry bundle of
  `https://onelitefeather.net/en` against `pnpm-lock.yaml`.
- **Workers Paid plan.** On Free, a request gets 10 ms CPU. A server render
  here needs more, so Cloudflare aborted renders midway (error 1102). The abort
  left Vue's module-global current instance pointing at the dead request, and
  every later request in that isolate failed with
  `Cannot redefine property: $i18n` until Cloudflare recycled it — 40–60 % of
  all requests. `limits.cpu_ms` in `nuxt.config.ts` only guards against
  runaway renders; keep it at ten times the measured p99 CPU time or more,
  never near a normal render, or the same failure returns.
- **The concurrency check has two jobs.** In CI it runs against
  `pnpm preview:prod` and catches per-request state leaking into module scope.
  It cannot catch CPU-limit aborts there — `wrangler dev` enforces no CPU
  limit — so run it against production after a deploy that changes
  dependencies, with low concurrency.
