# Tasks: add-threat-grouping

**Ships as:** `feat(threats)`. Proposal pull request `docs(openspec): propose add-threat-grouping`; code pull request `feat(threats): group the threat landscape by address, network and country`, opened from the last task.

**Dependencies**

- `add-threat-landscape-page` is merged and released (its code pull request and its gates A and B). This change modifies its requirements and reuses its layer, components and tests, so the code of this change starts from the `main` that contains them.
- Strix change `add-bot-groups` is released and routed: `GET /v1/groups` with `by=asn|country|protocol` (item field `protocolVersion` for protocol), the filters `asn`, `country`, `stage`, `protocol`, `brand`, `username`, `server` and `q` on `GET /v1/bots`, and the Kubernetes-FLUX Ingress prefix `/v1/groups`. Needed before the groups page (group 5) and the facets and protocol tokens (group 6) can be verified live. Other parts use fixtures.
- Strix change `add-activity-stream` is released and routed: `GET /v1/activity/stream` as Server-Sent Events (`bot` events with one bot-list item), with no buffering at the Ingress and the stream origin in the CORS allowlist. Needed before group 7 is verified live; without it the live updates fall back to polling, which ships anyway.
- The code pull request contains no file under `openspec/`. Checkboxes are ticked in a follow-up pull request.
- Tests follow F.I.R.S.T.: no network, no sleeps, injected clock and locale, fake timers for polling, fixtures instead of live calls, documentation addresses only (RFC 5737, RFC 3849) and documentation AS numbers (RFC 5398, 64496 to 64511).
- Tests are written before the code they test (red, then green). Each red task names its test file.

## 0. Gates

- [ ] 0.1 (manual) Proposal pull request `docs(openspec): propose add-threat-grouping` contains only `openspec/changes/add-threat-grouping/`, with the tasks unchecked. Merged after review. Verification: `openspec validate add-threat-grouping --strict` passes on `main`.
- [ ] 0.2 Gate: `add-bot-groups` answers. Verification: `curl -sS "https://api-lanius.onelitefeather.net/v1/groups?by=asn&sort=bots&limit=5"` returns an `items` array, and `curl -sS "https://api-lanius.onelitefeather.net/v1/bots?asn=<n>&limit=1"` returns a bot whose `asn` is `<n>`, for an `<n>` taken from the groups response. Record both in the code pull request. Only needed before task 5.6.
- [ ] 0.3 Capture fixtures shaped after one live response each, with documentation addresses and AS numbers only: `tests/threats/fixtures/groups-asn.json`, `groups-country.json`, `groups-50.json` (fifty groups), `groups-unknown.json` (one group with key `unknown`), `bots-asn.json` (up to 20 bots with `asn`), `bots-country.json`, `groups-error.json` (the error body). Verification: task 1.1 checks the properties.

## 1. Tests first (red)

- [ ] 1.1 Red: `tests/threats/group-fixtures.spec.ts` asserts that the fixtures use only contract keys, only documentation addresses and documentation AS numbers, and that the `unknown` group has `asn: null` and `asOrg: null` or `country: null` as its `by` requires.
- [ ] 1.2 Red: `tests/threats/parse-groups.spec.ts` accepts `groups-*.json`; rejects a missing top-level key, a wrong `by`, a group key that does not match its `by` (digits for asn, two letters for country, or `unknown`), a count that is not a non-negative integer, a `lastSeen` before `firstSeen`, more than 50 items and any unknown key.
- [ ] 1.3 Red: `tests/threats/parse-bots.spec.ts` (extended) accepts `bots-asn.json` and `bots-country.json`; rejects more than 20 items passed to the expansion and an `asn` field that is not a number or null.
- [ ] 1.4 Red: `tests/threats/group-urls.spec.ts`: the groups URL carries only `by`, `sort` and `limit=50`; an unknown `by` or `sort` is not sent; the bots URL for an expansion carries `asn=<n>` or `country=<cc>` and `limit=20`; a key of `unknown` builds no bots URL; an AS key that is not digits only builds no URL; the bot list URL builder accepts `asn` and rejects a value that is not digits only.
- [ ] 1.5 Red: `tests/threats/group-links.spec.ts`: the "show all" link for `asn 64500` on `en` is `/en/threat-landscape/bots?asn=64500`; for country `DE` on `de` it is `/de/threat-landscape/bots?country=DE`; for `unknown` it is the unfiltered list.
- [ ] 1.6 Red: `tests/threats/sort-headers.spec.ts`: the mapping from a header to a sort value and to `aria-sort` gives `descending` on the active column and `none` on the others; activating the active header toggles the direction; the default is `last_seen` descending.
- [ ] 1.7 Red: `tests/threats/feed-rows.spec.ts`: the feed maps the bot list response to rows with one row per address, the `limit` of ten, and no pagination; a response with duplicate addresses (not expected from Strix) shows the address once.
- [ ] 1.8 Red: `tests/threats/expansion-state.spec.ts` (fake fetch): a first expansion sends one request; collapse and expand again send none; a failed request shows the unavailable state and a retry sends one request again; an `unknown` group sends no request.
- [ ] 1.9 Red: `tests/threats/group-view-state.spec.ts`: pure function: `loading` while pending; `ready` for a valid document; `empty` for an empty `items`; `unavailable` for a network error, an HTTP 404, an HTTP 5xx, a timeout and an invalid document; a document with 50 items sets `truncated: true`.
- [ ] 1.10 Red: `tests/threats/query-filter.spec.ts`: a query value of `asn=64500` is applied only after mount (the function returns the default before the mount call); `asn=abc`, `asn=-1` and `country=DEU` are ignored and produce no request parameter.
- [ ] 1.11 Red: `tests/architecture/threat-query-reads.spec.ts`: in `layers/threats/**` and `pages/threat-landscape/**`, a read of `route.query` or `useRoute()` appears only inside an `onMounted` callback; any other read fails. The test fails on a read in a template, a computed value and the setup body, and it is written before the rule is relaxed in `request-independent-render.spec.ts` (task 4.5).
- [ ] 1.12 Red: `tests/architecture/threats-layer.spec.ts` (extended): no `v-html`, `innerHTML` or `outerHTML` in the new files; no `href` or `to` binding built from a group key outside the group link helper.
- [ ] 1.13 Red: `tests/threats/group-components.spec.ts` (happy-dom, `// @vitest-environment happy-dom`): the toggle exposes `aria-pressed` on the selected option and switches on Space and Enter; the disclosure button has `aria-expanded` and `aria-controls` and toggles on Enter and Space; an AS name with an HTML tag renders as text and creates no element; the table has one row per group with the label, bots, sessions, dates and stage; the narrow list renders one two-line item per bot.
- [ ] 1.14 Red: `tests/threats/groups-seo.spec.ts`: the groups page sets title and description through i18n keys; it does not set `noindex`; the overview and the list link to `/threat-landscape/groups`; the groups page renders the DB-IP credit with a link.
- [ ] 1.15 Red: `tests/threats/sitemap-groups.spec.ts`: the static sitemap entries contain `/de/threat-landscape/groups` and `/en/threat-landscape/groups` with alternates (extends `tests/seo/robots-sitemap.spec.ts`).
- [ ] 1.16 Red: `tests/threats/i18n-groups.spec.ts`: every new key exists in `de.json` and `en.json`; the unknown label is "unbekannt" and "unknown".

## 2. Domain layer (green)

- [ ] 2.1 Extend `layers/threats/types.ts` with the group document type, the group item and the `by` and `sort` unions (type-only exports).
- [ ] 2.2 Implement `layers/threats/utils/parseGroups.ts` and make 1.2 green; extend `parseBots.ts` for 1.3.
- [ ] 2.3 Extend `layers/threats/utils/urls.ts` (`groupsUrl`, `groupBotsUrl`, the `asn` parameter of `botsUrl`) and make 1.4 green.
- [ ] 2.4 Implement `layers/threats/utils/groupLinks.ts` (1.5) and `sortHeaders.ts` (1.6).
- [ ] 2.5 Implement `layers/threats/utils/groupViewState.ts` (1.9) and `queryFilter.ts` (1.10): the function takes the query as a parameter and is called only from `onMounted`.
- [ ] 2.6 Implement the feed row mapping in `layers/threats/utils/feedRows.ts` (1.7).
- [ ] 2.7 Implement `layers/threats/utils/expansionState.ts` (1.8) as a pure state machine with the request as a parameter.
- [ ] 2.8 Make 1.12 green for the domain layer.

## 3. Composables (thin wiring)

- [ ] 3.1 Red: `tests/threats/use-groups.spec.ts` reads the composable source and asserts the client-only request (`server: false`), the URL builder, the guard, and no `route.query` outside `onMounted`.
- [ ] 3.2 Green: `layers/threats/composables/useGroups.ts` (grouping and sort as refs; request on mount and on change; 10-second timeout) and `useGroupExpansion.ts` (the expansion state of 2.7, one request per group).
- [ ] 3.3 Change `layers/threats/composables/useActivityFeed.ts` to read the bot list (`botsUrl` with `sort=last_seen` and `limit=10`) through the feed row mapping of 2.6; polling stays at `FEED_INTERVAL_MS` and the failure behaviour stays. Red first: `tests/threats/use-activity-feed.spec.ts` (fake fetch, fake timers) asserts the new URL and the unchanged 60-second interval.

## 4. Components and the architecture rule (red, then green)

- [ ] 4.1 Red: `tests/threats/bot-table.spec.ts` (happy-dom) covers the wide table (six headers, `aria-sort` on the active one), the narrow two-line list (one item per bot), and the absence of usernames as columns. Green: change `layers/threats/components/BotTable.vue` to the table and the narrow list, built from one row model.
- [ ] 4.2 Red: `tests/threats/sort-header.spec.ts`. Green: `layers/threats/components/BotSortHeader.vue` (a `<button>` inside `<th>` with `aria-sort`).
- [ ] 4.3 Red: `tests/threats/feed-filters.spec.ts`: the feed uses `BotFilters.vue` with the same labels as the list. Green: wire the feed to `BotFilters.vue` and `botListController.ts`; the feed hides the pagination control.
- [ ] 4.4 Green: `layers/threats/components/GroupTable.vue` (rows, toggle, truncation note), `GroupToggle.vue` (AS / country), `GroupRow.vue` (disclosure button and expansion), `GroupBots.vue` (up to 20 bots, the unavailable state with retry, the "show all" link). Tests from 1.13 must be green.
- [ ] 4.5 Relax `tests/architecture/request-independent-render.spec.ts` only as far as task 1.11 requires: a `route.query` read inside `onMounted` is allowed in the threat paths; every other read still fails. Verification: 1.11 and the existing architecture tests are green.
- [ ] 4.6 Add the ESLint rule check for the new paths (`vue/no-v-html` error under `layers/threats/**` and `pages/threat-landscape/**`, already set by the threat landscape change). Verification: `pnpm lint` is clean for the new files.

## 5. Pages and copy

- [ ] 5.1 Red: `tests/threats/feed-page.spec.ts` (happy-dom): the overview's feed renders one row per address from a fixture, the search and the stage and country filters are present, and the button to the full list is present.
- [ ] 5.2 Green: change `pages/threat-landscape/index.vue` to the feed layout and the link to the groups page. Keep the explanation and the method text of the threat landscape change.
- [ ] 5.3 Red: `tests/threats/bot-list-page.spec.ts`: the list shows the table, the sort headers, the AS filter from the URL after mount (fixture), the "load more" control and the link to the groups page.
- [ ] 5.4 Green: change `pages/threat-landscape/bots/index.vue` to the table layout, the sort headers, the optional AS filter (read in `onMounted`), and the groups link.
- [ ] 5.5 Red: `tests/threats/groups-page.spec.ts`: the toggle, the table, the truncation note at 50 groups, the expansion, the "show all" link and the honesty notes (no verdict, the `generatedAt` time, the DB-IP credit).
- [ ] 5.6 Green: `pages/threat-landscape/groups/index.vue` as the orchestrator with `usePageSeo`, i18n keys and the composables. Only after gate 0.2 is recorded; before it, the fixtures prove the behaviour and the page shows its unavailable state against the live endpoint.
- [ ] 5.7 Add the `threats` keys for the groups page, the toggle, the table headers, the sort labels, the unknown label, the "show all" link, the truncation note and the expansion states to `i18n/locales/de.json` and `i18n/locales/en.json`. Verification: `tests/i18n/message-keys.spec.ts` and `unused-keys.spec.ts` are green; the German and English wording is reviewed by a maintainer (manual).
- [ ] 5.8 Verify with the architecture tests that the new page reads no `route.query` outside `onMounted` and that `tests/architecture/edge-cache-rules.spec.ts` holds for `/en/threat-landscape/groups` and `/de/threat-landscape/groups`.

## 6. Sitemap and links

- [ ] 6.1 Green for 1.15: add `/threat-landscape/groups` to the static entries of `server/api/__sitemap__/index-pages.ts` (or the sitemap source that `add-threat-landscape-page` task 6.3 uses), with the alternates for both locales.
- [ ] 6.2 Verify in the production build that the sitemap lists the groups page for both locales and that no bot detail page is listed. Verification: `seo:check` against `pnpm preview:prod` lists the page.

## 7. Quality gates and documentation

- [ ] 7.1 Update `AGENTS.md`: in the caching section, state the rule that a `route.query` read in the threat pages is allowed only in `onMounted` for the bot list's filter, and that the groups page fetches in the browser as well. Verification: review in the code pull request.
- [ ] 7.2 Run `pnpm lint`, `pnpm typecheck`, `pnpm quality` (the baseline must not rise; `quality-baseline.json` is not changed to make it pass) and `pnpm test`. Verification: all four are green.
- [ ] 7.3 Run `pnpm build` with `NODE_ENV=production`, then `pnpm preview:prod`, then `node scripts/cache-check.mjs --base http://localhost:8788`. Verification: the build passes and the cache rules hold for `/en/threat-landscape/groups` and `/de/threat-landscape/bots?asn=...` (same cached markup for any query string).
- [ ] 7.4 Browser check at 360 pixels and at desktop width against the preview, with a fixture server on another port (CORS allowlist for `http://localhost:<port>` for this check only). Verification: loading, ready, empty, unavailable and truncated states on the groups page; the expansion by keyboard only; the narrow two-line rows with no horizontal scroll; a hostile AS name (an HTML tag) rendered as text; no console errors. Screenshots of each state are attached to the code pull request.
- [ ] 7.5 Run the honeypot guard against the fixture server and confirm that the groups and bot responses contain no field outside the contract. Verification: the check is recorded in the code pull request.

## 8. Query field, facets and release names (tests first)

- [ ] 8.1 Gate: the extra filters and `by=protocol` answer (`curl -sS "https://api-lanius.onelitefeather.net/v1/groups?by=protocol&sort=bots&limit=5"` returns items with `protocolVersion`; `curl -sS "https://api-lanius.onelitefeather.net/v1/bots?protocol=47&limit=1"` answers with `protocol` 47). Verification recorded in the code pull request before task 8.9.
- [ ] 8.2 Red: `tests/threats/minecraft-versions.spec.ts`: known numbers (47, 340, 754, 763, 765, 767, 769, 770, 771, 772, 773, 774) map to their release names; `-1` maps to the status-ping label in both languages; 999 maps to "Protokoll 999" / "protocol 999" with no release name; every release name appears once; `version:1.8` resolves to 47 and an unknown or ambiguous name does not resolve.
- [ ] 8.3 Green: `layers/threats/utils/minecraftVersions.ts` with the table (source: minecraft.wiki protocol version list, checked at implementation time, recorded in the code pull request), `protocolLabel` and `resolveVersion`.
- [ ] 8.4 Red: `tests/threats/parse-query.spec.ts`: `country:NL asn:33915 stage:payload 83.82.` yields the tokens and `q`; `server:"a b"` keeps the space; `\"` escapes a quote; an unknown key, `country:NLD`, `asn:abc`, `stage:boom`, a repeated key and `version:9.9` each produce an error with the token and a position and are not in the tokens; the tokens map to `country`, `asn`, `stage`, `protocol`, `brand`, `username`, `server` and `q`.
- [ ] 8.5 Green: `layers/threats/utils/parseQuery.ts` (pure, no DOM, no clock) and the token-to-parameter map. Make 8.4 green.
- [ ] 8.6 Red: `tests/threats/query-chips.spec.ts` (happy-dom): each valid token is a chip; removing a chip removes its text and its parameter; an invalid token shows an inline error and no request carries it; the chips and the request are built from the same token list.
- [ ] 8.7 Green: `layers/threats/components/QueryField.vue`, `QueryChips.vue`, `QueryError.vue`; `BotFilters.vue` delegates the query to them. The state lives in a composable; the URL is read only in `onMounted` (task 4.5 rule).
- [ ] 8.8 Red: `tests/threats/facets.spec.ts`: facet values come from `groupsUrl(by=country|asn|protocol, limit=8)`; a click appends a token; a row click on country, AS, stage or version appends its token; a value that is not valid is not appended. Green: `layers/threats/components/Facets.vue` and the wiring in the overview and the list.
- [ ] 8.9 Red then green: the `protocol` version text in the top-protocols ranking of the overview, in the bot detail session details and in the version facet uses `protocolLabel` only (architecture test `tests/architecture/protocol-labels.spec.ts` reads these files and fails on a bare protocol number outside `protocolLabel`).
- [ ] 8.10 Red then green: FAQ copy and the query help text in `i18n/locales/de.json` and `en.json`; `tests/i18n/message-keys.spec.ts` green.

## 9. Live updates (tests first)

- [ ] 9.1 Gate: `add-activity-stream` answers (`curl -N -H "Origin: https://onelitefeather.net" "https://api-lanius.onelitefeather.net/v1/activity/stream"` streams `event: bot` lines without buffering). Recorded before task 9.7 is verified live.
- [ ] 9.2 Red: `tests/threats/stream-merge.spec.ts`: a `bot` event with an existing address replaces its row; a new address matching the filters is inserted at the top; a non-matching one is ignored; the list never exceeds its size; the function is pure and takes the filter predicate as a parameter.
- [ ] 9.3 Green: `layers/threats/utils/streamMerge.ts`.
- [ ] 9.4 Red: `tests/threats/use-live-stream.spec.ts` (fake `EventSource`, fake timers): the stream opens when visible and closes when hidden, and reopens when visible again; an error switches to polling and keeps the rows; without `EventSource` the polling starts; the "Live" flag is true only while connected; no request is made to the stream URL while hidden.
- [ ] 9.5 Green: `layers/threats/composables/useLiveStream.ts` around `streamMerge.ts` and the polling utility `layers/threats/utils/polling.ts` of `add-threat-landscape-page` (its task 2.4); `useActivityFeed.ts` and the bot list use it.
- [ ] 9.6 Red then green: `tests/threats/live-indicator.spec.ts` (happy-dom): "Live" is shown only while connected; the polling notice is shown on fallback.
- [ ] 9.7 Live check (manual, after the Strix release): a visitor on the overview sees a new address appear without reload, and the indicator changes when the stream is stopped on the server. Recorded in the code pull request.

## 10. FAQ and schema (tests first)

- [ ] 10.1 Red: `tests/threats/faq.spec.ts`: the FAQ has the required questions (of the threat-faq spec) in both languages; every question has an answer; the answer on passwords states that passwords are not stored; the retention answer says 365 days; the removal answer names the imprint contact address.
- [ ] 10.2 Red: `tests/threats/faq-schema.spec.ts`: the `FAQPage` data contains the same questions and answers as the visible FAQ, and no address, figure or network name; the data is not a second `WebPage`.
- [ ] 10.3 Green: `layers/threats/utils/faq.ts` (keys only), `layers/threats/components/ThreatFaq.vue` (native `details`/`summary`), the schema emitter through the nuxt-schema-org helper (linked to the WebPage node from `usePageSeo`). Copy in `i18n/locales/de.json` and `en.json`.
- [ ] 10.4 Red then green: `tests/threats/privacy-consistency.spec.ts`: the FAQ retention and removal answers agree with the honeypot section of `pages/privacy.vue` (365 days, contact address).
- [ ] 10.5 Verification: the FAQ wording is reviewed by a maintainer (manual) before the release pull request is merged.

## 11. Open the code pull request (implementation ends here)

- [ ] 11.1 Open the code pull request from a branch of `main` with the title `feat(threats): group the threat landscape by address, network and country`. The description follows the repository's pull request template (or the sections used by recent pull requests), in English, and includes the gate evidence of 0.2, the results of 7.1 to 7.5, the screenshots, and the status of the translation review and the Strix release. It contains no file under `openspec/` and no session attribution line. Verification: CI (`build`, `quality`, `test`) is green, and `git diff --name-only origin/main` shows no path starting with `openspec/`.
