# Tasks: add-threat-landscape-page

**Ships as:** `feat(threats)`. Proposal pull request `docs(openspec): propose add-threat-landscape-page`; code pull request `feat(threats): add the threat landscape page`. The page goes live only with the release pull request that release-please creates after the code pull request is merged.

**Dependencies**

- Inbound from Kubernetes-FLUX `add-minecraft-honeypot`: its pull request 2 (`feat(products): publish the honeypot statistics`) must be merged and verified (its group 9), so that the public Strix route `api-lanius.onelitefeather.net` is live; and the Strix CORS allowlist must include the website origin. Gate A in group 0.
- Inbound from `add-stats-api` (Strix) and `add-honeypot-server` (Lanius): the response contract of `add-stats-api` is the document this page reads.
- Gate B: at least 14 days of public data (decision in `design.md`), which is the upper end of the one to two weeks in the proposal.
- The code pull request contains no file under `openspec/`. Checkboxes are ticked in a follow-up pull request.
- Tests follow F.I.R.S.T. (no network, no sleeps, injected clock for the freshness text, fixtures instead of live calls).

## 0. Proposal and gates

- [ ] 0.1 (manual) Open the proposal pull request `docs(openspec): propose add-threat-landscape-page` from branch `docs/openspec-propose-add-threat-landscape-page`. It contains only `openspec/changes/add-threat-landscape-page/`. Merge it. Verification: `openspec validate add-threat-landscape-page --strict` passes on `main`.
- [ ] 0.2 Gate A: the public route answers. Verification: `curl -sS "https://api-lanius.onelitefeather.net/v1/stats?range=7d" | jq -r '.range'` prints `7d`, and the `Access-Control-Allow-Origin` header for `Origin: https://onelitefeather.net` is present.
- [ ] 0.3 Gate B: the public data has been collected for at least 14 days. Verification: record the first `generatedAt` with a non-zero `totals.handshakes` in the code pull request; the difference to today is at least 14 days.
- [ ] 0.4 Capture fixtures. Save one live response per range into `tests/threats/fixtures/stats-24h.json`, `stats-7d.json` and `stats-30d.json`, and one response with `uniqueSources` set to `null` (the 30-day response). Verification: each file contains only the contract keys (no address, username, text or ASN), which the test of task 1.1 checks.

## 1. Tests first (red)

- [ ] 1.1 Red: `tests/threats/parse-stats.spec.ts` accepts the fixtures; rejects a missing top-level key, a wrong type, a non-integer count, an unknown range, a top list with more than 10 entries and any unknown top-level key (the privacy guard); accepts `uniqueSources: null`.
- [ ] 1.2 Red: `tests/threats/series-path.spec.ts`: the path has one point per data point with monotonically increasing x; the y scale maps the maximum to the top of the area; an all-zero series gives a flat line and no division by zero; a single point gives a valid path.
- [ ] 1.3 Red: `tests/threats/view-state.spec.ts`: the pure function gives `loading` while the request is pending, `ready` for a valid document, `empty` when every total is zero, `unavailable` for a network error, an HTTP error and an invalid document, and `partial` when only `uniqueSources` is `null`; the freshness text ("just now", "3 minutes ago", "2 hours ago") depends only on the injected `now`.
- [ ] 1.4 Red: `tests/threats/rank-bars.spec.ts`: bar widths are relative to the largest count (the largest is 100 %); an empty ranking and all-zero counts give 0 % without `NaN`; ties keep their order from the document.
- [ ] 1.5 Red: `tests/threats/stats-url.spec.ts`: the URL is built from the configured base and the selected range only; an unknown range is not sent.

## 2. Domain layer (green)

- [ ] 2.1 Create `layers/threats/nuxt.config.ts` (an empty `defineNuxtConfig({})`, as the opencollective layer does), `layers/threats/types.ts` with the document types (type-only exports) and `layers/threats/index.ts`, which exports only the composable and types.
- [ ] 2.2 Implement `layers/threats/utils/parseThreatStats.ts` (the type guard) and make 1.1 green.
- [ ] 2.3 Implement `layers/threats/utils/seriesPath.ts` (1.2), `layers/threats/utils/viewState.ts` (1.3), `layers/threats/utils/rankBars.ts` (1.4) and `layers/threats/utils/statsUrl.ts` (1.5). Each is green before the next starts.

## 3. Composable (thin wiring)

- [ ] 3.1 Red: `tests/threats/use-threat-stats.spec.ts` reads the composable source and asserts that the request is made on the client only (`server: false`), that it uses the URL builder, and that it does not use `route.query`.
- [ ] 3.2 Green: `layers/threats/composables/useThreatStats.ts` with `useFetch` (`server: false`), the base URL from `useRuntimeConfig().public.threatsApiBase`, the guard of 2.2 and the view state of 2.3, exposed as refs for the page.

## 4. Components (red, then green)

- [ ] 4.1 Red: happy-dom component tests (`// @vitest-environment happy-dom`): `ThreatStatTiles` shows each total with its label and shows "not available" for `null`; `ThreatSeriesChart` renders an `svg` with `role="img"`, an `aria-label` and a visually hidden table with the same values; `ThreatRankList` renders one row per entry with the count.
- [ ] 4.2 Green: `layers/threats/components/ThreatStatTiles.vue`, `ThreatSeriesChart.vue`, `ThreatRankList.vue` and `ThreatStatus.vue` (loading skeleton, empty, unavailable with retry). Colours come from MD3 role tokens only.
- [ ] 4.3 Verify the architecture rules pass: `tests/architecture/module-boundaries.spec.ts`, `layer-name-collisions.spec.ts`, `unused-components.spec.ts` and `lazy-components.spec.ts`.

## 5. Page and copy

- [ ] 5.1 Red: `tests/threats/page-seo.spec.ts` reads `pages/threats.vue` and asserts that it sets the title and description through `usePageSeo` with i18n keys, that it does not read `route.query`, and that it renders the DB-IP attribution.
- [ ] 5.2 Green: `pages/threats.vue` as the orchestrator: range selector (component state, default 7d), tiles, time series, five rankings, the method and limits text, the privacy notice, the DB-IP attribution, and the freshness line.
- [ ] 5.3 Add the `threats` keys to `i18n/locales/de.json` and `i18n/locales/en.json`. Verification: `tests/i18n/message-keys.spec.ts` and `unused-keys.spec.ts` are green; the German and English texts are reviewed by a maintainer (manual) before gate B closes.

## 6. Navigation, sitemap and configuration

- [ ] 6.1 Add the `threats` entry to `layers/navigation/navItems.ts` as a link with a text key. Verification: `tests/architecture/nav-active-state.spec.ts` is green.
- [ ] 6.2 Add `runtimeConfig.public.threatsApiBase` to `nuxt.config.ts` with the default `https://api-lanius.onelitefeather.net` and the override `NUXT_PUBLIC_THREATS_API_BASE`. Verification: `tests/architecture/production-config.spec.ts` is green.
- [ ] 6.3 Verify the sitemap contains `/threats` for both locales in the production build. If the route is missing, add it to the static entries of the sitemap source and to `tests/seo/robots-sitemap.spec.ts`. Verification: the test is green and `seo:check` (against `pnpm preview:prod`) lists the page.

## 7. Privacy and attribution

- [ ] 7.1 Add a paragraph to the privacy notice (German and English, under `content/law`) that describes the honeypot: the website shows aggregates only; network addresses are kept in internal logs for seven days; passwords are never stored. Verification: the text is reviewed by a maintainer (manual) before gate B closes; `tests/content` is green.
- [ ] 7.2 DB-IP attribution on the page (task 5.2) with a link to the DB-IP site, as required by CC BY 4.0. Verification: `tests/threats/page-seo.spec.ts` (5.1) asserts that it is rendered.

## 8. Quality gates and documentation

- [ ] 8.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm quality` (the baseline must not rise) and `pnpm test`. Verification: all four are green; the contrast test covers the new tokens.
- [ ] 8.2 Run `pnpm build` with `NODE_ENV=production` and `pnpm preview:prod`, then `node scripts/cache-check.mjs --base http://localhost:8788`. Verification: the build passes and the cache rules still hold for `/en/threats` and `/de/threats`.
- [ ] 8.3 Browser check against the preview with a local fixture server on another port (CORS allowlist containing `http://localhost:<port>` for this check only): loading, ready, empty, unavailable and partial states render, with no console errors. Verification: screenshots of each state are attached to the code pull request.
- [ ] 8.4 Update `AGENTS.md`: add `threats` to the layer list and to the caching section, stating that the statistics are fetched on the client and why. Verification: review in the code pull request.

## 9. Open the code pull request (implementation ends here)

- [ ] 9.1 Open the code pull request from a branch of `main` with the title `feat(threats): add the threat landscape page`. The description follows the repository's pull request template (or the sections used by recent pull requests), in English, and includes the gate evidence of 0.2 to 0.4, the results of 8.1 to 8.3, the review status of the German and English copy, and the privacy text status. It contains no file under `openspec/` and no session attribution line. Verification: CI (`build`, `quality`, `test`) is green, and `git diff --name-only origin/main` shows no path starting with `openspec/`.

## 10. After merge: release and live check (not part of the code pull request)

These steps can only happen after the code pull request is merged and the release pull request is created, so they are listed after its opening task.

- [ ] 10.1 (manual) Merge the release-please release pull request that contains `feat(threats)`, only when gates A and B hold. Deploy follows the release. Verification: the release pull request shows the new version, and the Workers deployment finishes.
- [ ] 10.2 Live check of both locales. Verification: `curl -sI https://onelitefeather.net/en/threats` and `/de/threats` return `200`; in a browser the page reaches the ready state with live figures, the DB-IP attribution is visible and the console shows no errors.
- [ ] 10.3 Cache and SEO after deploy. Verification: `node scripts/cache-check.mjs --base https://onelitefeather.net` shows no new violation for the threats pages; `seo:check --no-mock` passes for both locales; the sitemap index lists the threats pages.
- [ ] 10.4 Record the live check in the release pull request and close the proposal's open questions in a follow-up pull request (checkboxes are ticked there, never in the code pull request).
