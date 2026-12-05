# Tasks: add-threat-landscape-page

**Ships as:** `feat(threats)`. Proposal pull request `docs(openspec): propose add-threat-landscape-page` (pull request 725); code pull request `feat(threats): add the threat landscape page`. The pages go live only with the release pull request that release-please creates after the code pull request is merged.

**Dependencies**

- Inbound from Kubernetes-FLUX `add-minecraft-honeypot`: its pull request 2 (`feat(products): publish the honeypot statistics`) must be merged and verified, so that the public Strix route `api-lanius.onelitefeather.net` is live, and the Strix CORS allowlist contains the website origin. Gate A in group 0.
- Inbound from the Strix change that adds the durable store and the per-bot endpoints (`/v1/bots`, `/v1/bots/{ip}`, `/v1/activity`), and from `add-stats-api`. The response shapes in the addendum of 2026-12-05 to the honeypot contract are the documents this page reads; the Strix change publishes them.
- Inbound from Lanius: session identifiers on every event and a `disconnect` event with the session duration.
- Gate B: at least one day of public data (no longer 14 days; decision in `design.md`, D8 and the migration plan).
- The code pull request contains no file under `openspec/`. Checkboxes are ticked in a follow-up pull request.
- Tests follow F.I.R.S.T.: no network, no sleeps, injected clock and locale, fake timers for polling, fixtures instead of live calls, documentation addresses only.
- Tests are written before the code they test (red, then green). Each red task names its test file.

## 0. Proposal and gates

- [ ] 0.1 (manual) Update pull request 725 with the revised `openspec/changes/add-threat-landscape-page/` (proposal, design, tasks, spec). Merge it after review. Verification: `openspec validate add-threat-landscape-page --strict` passes on `main`.
- [ ] 0.2 Gate A: the public routes answer. Verification: `curl -sS "https://api-lanius.onelitefeather.net/v1/stats?range=7d" | jq -r '.range'` prints `7d`; `curl -sS "https://api-lanius.onelitefeather.net/v1/bots?limit=1"` and `curl -sS "https://api-lanius.onelitefeather.net/v1/activity?limit=1"` return JSON with an `items` array; the `Access-Control-Allow-Origin` header for `Origin: https://onelitefeather.net` is present on all four routes.
- [ ] 0.3 Gate B: at least one day of public data. Verification: `/v1/stats?range=24h` has `totals.handshakes` greater than zero, and `/v1/bots?limit=1` returns an item whose `firstSeen` is at least one day before the check. Record the values and the time of the check in the code pull request.
- [ ] 0.4 Capture fixtures, hand-made and shaped after one live response each: `tests/threats/fixtures/stats-24h.json`, `stats-7d.json`, `stats-30d.json`, `bots-page.json` (with a cursor), `bot-detail.json` (with two sessions and their events), `bot-detail-empty.json` (no sessions), `activity.json`, and `not-found.json` (the 404 body). Verification: each file uses only the contract keys, and every address in every file is from a documentation range (RFC 5737 or RFC 3849). Task 1.1 checks both properties. No live address, username or text is committed.

## 1. Architecture and tests first (red)

- [ ] 1.1 Red: `tests/threats/fixtures.spec.ts` asserts the fixture properties of 0.4 (contract keys only, documentation addresses only, no ASN or raw text beyond the contract).
- [ ] 1.2 Red: `tests/threats/parse-stats.spec.ts` accepts `stats-*.json`; rejects a missing top-level key, a wrong type, a non-integer count, an unknown range, a ranking with more than ten entries and any unknown top-level key; accepts `uniqueSources: null`.
- [ ] 1.3 Red: `tests/threats/parse-bots.spec.ts` accepts `bots-page.json` and `bot-detail*.json` and `activity.json`; rejects more than five usernames, more than 20 recent sessions, a non-string text value, an address that is not an IP, and any unknown key.
- [ ] 1.4 Red: `tests/threats/bot-text.spec.ts` (happy-dom, see 4.1): a username containing an HTML image tag with an error handler renders as text and creates no image element; a chat text with an `https://` address creates no link element; a control character and a right-to-left override render in visible form; a 255-character token is present in the output unchanged.
- [ ] 1.5 Red: `tests/architecture/threats-layer.spec.ts`: `layers/threats/index.ts` exports only composables and `type` exports; no file under `layers/threats/` or `pages/threat-landscape/` contains `v-html`, `innerHTML`, `outerHTML`, `insertAdjacentHTML` or `dangerouslySetInnerHTML`; no `href`, `to` or `src` binding names a bot field (only the detail-link helper); no `route.query` is read; every `Intl.DateTimeFormat` and `toLocale*` call in the layer names a time zone or is a relative-time call.
- [ ] 1.6 Red: `tests/threats/page-seo.spec.ts`: the detail page sets `robots: 'noindex, follow'` through `usePageSeo`; the overview and the list do not; all three set title and description through i18n keys; the overview renders the DB-IP credit with a link; the list and the detail render it too.
- [ ] 1.7 Red: `tests/threats/sitemap-bots.spec.ts` reads `nuxt.config.ts` and asserts that `sitemap.exclude` contains `/*/threat-landscape/bots/*` and that the route rules give `/en/threat-landscape/bots/*` and `/de/threat-landscape/bots/*` the `noindex, follow` robots value.
- [ ] 1.8 Red: `tests/threats/series-path.spec.ts`: one point per data point with monotonically increasing x; the maximum maps to the top of the area; an all-zero series gives a flat line without division by zero; a single point gives a valid path.
- [ ] 1.9 Red: `tests/threats/view-state.spec.ts`: a pure function returns `loading` while pending, `ready` for a valid document, `empty` when every total is zero, `unavailable` for a network error, an HTTP error, a timeout and an invalid document, `partial` when only `uniqueSources` is `null`, and `not-found` for a 404 body and for a segment that is not an IP address (no request).
- [ ] 1.10 Red: `tests/threats/rank-bars.spec.ts`: bar widths are relative to the largest count (the largest is 100 %); an empty ranking and all-zero counts give 0 % without `NaN`; ties keep their order from the document.
- [ ] 1.11 Red: `tests/threats/urls.spec.ts`: the statistics URL is built from the configured base and the selected range only; the bots URL carries only the stated filters, the sort, the limit and the cursor; the bot URL percent-encodes the address (IPv6 included); a segment that is not an IP address is rejected before a request; an unknown range or sort is not sent.
- [ ] 1.12 Red: `tests/threats/relative-time.spec.ts`: the relative text depends only on the injected `now` and locale ("just now", "3 minutes ago", "2 hours ago", and the German equivalents); the absolute text uses Europe/Berlin for an instant that is 12:00 UTC, and shows 13:00 in winter and 14:00 in summer.
- [ ] 1.13 Red: `tests/threats/polling.spec.ts` with fake timers: one request per 60 seconds while visible; no request while hidden; one immediate request when visible again; a failed request keeps the previous entries and records the time of the last success; the timer is cleared on dispose.
- [ ] 1.14 Red: `tests/threats/display-text.spec.ts`: control characters and bidirectional overrides become visible forms; ordinary text, including emoji and accented letters, is unchanged.

## 2. Domain layer (green)

- [ ] 2.1 Create `layers/threats/nuxt.config.ts` (an empty `defineNuxtConfig({})`, as the opencollective layer does), `layers/threats/types.ts` with the document types (type-only exports) and `layers/threats/index.ts`, which exports only the composables and types the pages use.
- [ ] 2.2 Implement `layers/threats/utils/parseThreatStats.ts`, `parseBots.ts` (list, detail and activity guards) and make 1.2 and 1.3 green. Each guard rejects unknown keys.
- [ ] 2.3 Implement `layers/threats/utils/seriesPath.ts` (1.8), `viewState.ts` (1.9), `rankBars.ts` (1.10), `urls.ts` (1.11), `relativeTime.ts` (1.12) and `displayText.ts` (1.14). Each is green before the next starts.
- [ ] 2.4 Implement `layers/threats/utils/polling.ts` (1.13) as a function that takes the request, the clock, the visibility source and the interval as parameters.
- [ ] 2.5 Make 1.1 and 1.5 green for the domain layer (the architecture rules apply to the layer from this point).

## 3. Composables (thin wiring)

- [ ] 3.1 Red: `tests/threats/use-threat-stats.spec.ts` reads the composable source and asserts that the request is made on the client only (`server: false`), that it uses the URL builder and the guard, and that it does not use `route.query`.
- [ ] 3.2 Green: `layers/threats/composables/useThreatStats.ts` (overview statistics, range as a ref), `useBotList.ts` (filters, sort, cursor, rows appended on "load more"), `useBotDetail.ts` (one bot, address from the route) and `useActivityFeed.ts` (polling through 2.4, pause while hidden). Each returns refs for the page and uses the 10-second abort timeout.
- [ ] 3.3 Red: `tests/threats/use-bot-list.spec.ts` (fake fetch): a change of filter or sort replaces the rows; "load more" appends; no cursor hides the control.

## 4. Components (red, then green)

- [ ] 4.1 Red: happy-dom component tests (`// @vitest-environment happy-dom`): `BotText` renders bot text as text (1.4 cases); `ThreatStatTiles` shows each total with its label and "not available" for `null`; `ThreatSeriesChart` renders an `svg` with `role="img"`, an `aria-label` and a visually hidden table with the same values; `ThreatRankList` renders one row per entry with the count; `BotTable` renders one row per bot with a link to its detail and no bot text outside `BotText`.
- [ ] 4.2 Green: `layers/threats/components/BotText.vue` (the only component that renders bot-supplied strings: interpolation only, `displayText`, a wrapping class), `ThreatStatTiles.vue`, `ThreatSeriesChart.vue`, `ThreatRankList.vue`, `ThreatStatus.vue` (loading, empty, unavailable with retry, not-found), `ThreatActivityFeed.vue`, `BotFilters.vue`, `BotTable.vue`, `BotFacts.vue` and `BotTimeline.vue`. Colours come from MD3 role tokens only.
- [ ] 4.3 Add the ESLint rule: in `eslint.config.mjs`, `vue/no-v-html: 'error'` for `layers/threats/**` and `pages/threat-landscape/**`. Verification: `pnpm lint` reports an error for a temporary `v-html` in a test file under those paths, then the file is removed.
- [ ] 4.4 Verify the architecture rules pass: `tests/architecture/module-boundaries.spec.ts`, `layer-name-collisions.spec.ts`, `unused-components.spec.ts` and `lazy-components.spec.ts`.

## 5. Pages and copy

- [ ] 5.1 Green for 1.6: `pages/threat-landscape/index.vue` (overview), `pages/threat-landscape/bots/index.vue` (list) and `pages/threat-landscape/bots/[ip].vue` (detail) as orchestrators, with `usePageSeo` and i18n keys. The overview: range selector (component state, default 7d), tiles, time series, five rankings, the live feed, the method and limits text, the DB-IP credit and the freshness line. The list: filters, sort, table, "load more", credit. The detail: facts, timeline per session, credit, not-found state, `noindex`.
- [ ] 5.2 Add the `threats` keys to `i18n/locales/de.json` and `i18n/locales/en.json`, including the stage labels, the states and the relative-time phrases. Verification: `tests/i18n/message-keys.spec.ts` and `unused-keys.spec.ts` are green; the German and English texts are reviewed by a maintainer (manual) before the release pull request is merged.
- [ ] 5.3 Verify with the existing architecture tests that the pages read no `route.query` and that `tests/architecture/request-independent-render.spec.ts` and `edge-cache-rules.spec.ts` hold for the new paths.

## 6. Configuration, sitemap and navigation

- [ ] 6.1 Add `runtimeConfig.public.threatsApiBase` to `nuxt.config.ts` with the default `https://api-lanius.onelitefeather.net` and the override `NUXT_PUBLIC_THREATS_API_BASE`. Verification: `tests/architecture/production-config.spec.ts` is green.
- [ ] 6.2 Add the route rules for `/en/threat-landscape/bots/*` and `/de/threat-landscape/bots/*` (robots `noindex, follow`, the same cache headers as the other content pages), and `sitemap.exclude` with `/*/threat-landscape/bots/*`. Verification: 1.7 is green.
- [ ] 6.3 Verify the sitemap contains `/threat-landscape` and `/threat-landscape/bots` for both locales in the production build and no bot detail page. If the overview or the list is missing, add them to the static entries of `server/api/__sitemap__/index-pages.ts` and to `tests/seo/robots-sitemap.spec.ts`. Verification: the test is green and `seo:check` against `pnpm preview:prod` lists the pages.
- [ ] 6.4 (maintainer decision) Navigation entry under "Mehr" or in the footer, only if the maintainer decides so (proposal, open questions). If yes: add a link entry in `layers/navigation/navItems.ts` with a text key and verify with `tests/architecture/nav-active-state.spec.ts`. If no: no change.

## 7. Privacy notice and attribution

- [ ] 7.1 Red: `tests/threats/privacy-notice.spec.ts` reads `pages/privacy.vue` and asserts the honeypot section: the purpose, `Art. 6 Abs. 1 lit. f`, the data categories, `365 Tage`, the passwords statement, `Art. 21`, the removal contact address and the updated "Stand" date.
- [ ] 7.2 Green: add the honeypot section to `pages/privacy.vue` (German, following the existing sections), update the "Stand" date, and add the section to the table of contents. Verification: 7.1 is green; the balancing note in `design.md`, D8, is reviewed by the maintainer (manual) before the release pull request is merged.
- [ ] 7.3 DB-IP attribution on the three pages (task 5.1) with a link to the DB-IP site, as required by CC BY 4.0. Verification: `tests/threats/page-seo.spec.ts` (1.6) asserts that it is rendered on each page.

## 8. Quality gates and documentation

- [ ] 8.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm quality` (the baseline must not rise) and `pnpm test`. Verification: all four are green; the contrast test covers the new tokens.
- [ ] 8.2 Run `pnpm build` with `NODE_ENV=production` and `pnpm preview:prod`, then `node scripts/cache-check.mjs --base http://localhost:8788`. Verification: the build passes and the cache rules hold for `/en/threat-landscape`, `/de/threat-landscape/bots` and a bot detail path.
- [ ] 8.3 Browser check against the preview with a local fixture server on another port (CORS allowlist containing `http://localhost:<port>` for this check only). Verification: loading, ready, empty, unavailable, partial and not-found states render with no console errors; a bot with a hostile username (an HTML tag, a URL, a long token, a right-to-left override) renders as text, with no link and no horizontal scroll at 360 pixels. Screenshots of each state are attached to the code pull request.
- [ ] 8.4 Update `AGENTS.md`: add `threats` to the layer list and to the caching section, stating that the honeypot data is fetched in the browser and why (design D1). Verification: review in the code pull request.
- [ ] 8.5 Run the honeypot guard once against the live fixture server and confirm that the output contains no field outside the contract. Verification: the check is recorded in the code pull request.

## 9. Open the code pull request (implementation ends here)

- [ ] 9.1 Open the code pull request from a branch of `main` with the title `feat(threats): add the threat landscape page`. The description follows the repository's pull request template (or the sections used by recent pull requests), in English, and includes the gate evidence of 0.2 to 0.4, the results of 8.1 to 8.5, the review status of the German and English copy, and the status of the privacy text and the legal review. It contains no file under `openspec/` and no session attribution line. Verification: CI (`build`, `quality`, `test`) is green, and `git diff --name-only origin/main` shows no path starting with `openspec/`.

## 10. After merge: release and live check (not part of the code pull request)

These steps can only happen after the code pull request is merged and the release pull request is created, so they are listed after its opening task.

- [ ] 10.1 (manual) Merge the release-please release pull request that contains `feat(threats)`, only when gates A and B hold and the maintainer has approved the privacy text and the copy. Deploy follows the release. Verification: the release pull request shows the new version, and the Workers deployment finishes.
- [ ] 10.2 Live check of both locales. Verification: `curl -sI https://onelitefeather.net/en/threat-landscape` and `/de/threat-landscape/bots` return `200`; a bot detail page returns `200` with `X-Robots-Tag` or the robots meta tag containing `noindex`; in a browser the overview reaches the ready state with live figures and a feed, the DB-IP attribution is visible and the console shows no errors.
- [ ] 10.3 Cache and SEO after deploy. Verification: `node scripts/cache-check.mjs --base https://onelitefeather.net` shows no new violation for the threat-landscape pages; `seo:check --no-mock` passes for both locales; the sitemap lists the overview and the list and no bot detail page.
- [ ] 10.4 Removal path. Verification: a test removal of an address on staging (or a granted request) makes its detail page show not-found, removes it from the list and the feed, and keeps it out after the next ingestion cycle.
- [ ] 10.5 Record the live check in the release pull request and close the proposal's open questions in a follow-up pull request (checkboxes are ticked there, never in the code pull request).
