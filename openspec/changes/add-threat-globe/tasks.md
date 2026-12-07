# Tasks: add-threat-globe

**Ships as:** `feat(threats)`. Proposal pull request `docs(openspec): propose add-threat-globe`; code pull request `feat(threats): show bot sources on a globe`, opened from the last task.

**Dependencies and order**

- The proposal pull request is merged before the code pull request is opened.
- Rollout order (see `design.md`): launchpad release first, verified live; then Strix `add-bot-coordinates` is deployed. The tasks in section 0 that run after the release are the gates for the Strix deployment.
- `clarify-threat-landscape` is merged, or its requirement is the baseline of the delta in `specs/threat-landscape-page/spec.md`.
- The code pull request contains no file under `openspec/`. Checkboxes are ticked in a follow-up pull request.
- Tests follow F.I.R.S.T.: no network, no sleeps or wall-clock waits, an injected clock (`now` parameter) and fake timers where a timer is needed, fixtures only, documentation addresses (RFC 5737, RFC 3849) and documentation coordinates only, one behaviour per test, and no shared mutable state between tests.
- Each test is written before the code it tests (red, then green). Each red task names its test file.

## 0. Gates and rollout

- [ ] 0.1 (manual) Proposal pull request `docs(openspec): propose add-threat-globe` contains only `openspec/changes/add-threat-globe/` with the tasks unchecked. Merged after review. Verification: `openspec validate add-threat-globe --strict` passes on `main`.
- [ ] 0.2 (manual) Strix change `add-bot-coordinates` is not deployed before the launchpad release of this change is live. Verification: the release tag precedes the Strix deployment in the change log of both repositories.
- [ ] 0.3 Capture fixtures `tests/threats/fixtures/bot-coordinates.json`: one bot row with coordinates, one with `null` coordinates, one with no coordinate keys; and `tests/threats/fixtures/map-24h.json` with two points and one empty document. Documentation addresses and documentation coordinates only (for example `lat` 10.5 and `lon` 20.5). Verification: task 1.1 checks the properties.
- [ ] 0.4 (manual, after the launchpad release, before the Strix deployment) Verify live: the overview renders; the globe shows the target and the empty state; the browser console has no error; `GET /v1/map?range=24h` answers `404` or an empty document. Recorded in the follow-up pull request or the release notes.
- [ ] 0.5 (manual, after the Strix deployment) Verify live: arcs appear for the last 24 hours; a live session draws an arc that disappears after about a minute; reduced motion (browser setting) stops the motion; the DB-IP credit is visible. Recorded in the follow-up pull request or the release notes.

## 1. Tests first (red)

- [ ] 1.1 Red: `tests/threats/coordinates-fixtures.spec.ts` asserts that both fixtures use only contract keys, documentation addresses, documentation coordinates, and the three coordinate shapes (numbers, `null`, absent).
- [ ] 1.2 Red: `tests/threats/parse-bots.spec.ts` (extended) accepts a bot row, a bot detail and an activity item with `lat` and `lon` numbers; with both `null`; with both absent. It rejects one coordinate as a number with the other `null`; a `lat` above 90 or below -90; a `lon` above 180 or below -180; a non-finite number (`NaN`, `Infinity`); a string coordinate. It still rejects an unknown key on each of the three shapes.
- [ ] 1.3 Red: `tests/threats/parse-map.spec.ts` (new): accepts the valid document with two points; accepts an empty `points`; rejects a `null` coordinate in a point and then rejects the whole document; rejects an `ip` key in a point; rejects an unknown top-level key; rejects `range` other than `24h`; rejects more than 500 points; rejects a `lastSeen` that is not a timestamp.
- [ ] 1.4 Red: `tests/threats/urls-map.spec.ts` (extended): the map URL is `<base>/v1/map?range=24h` and nothing else is appended.
- [ ] 1.5 Red: `tests/threats/globe-arcs.spec.ts` (new, pure function, injected `now`): a point seen now has opacity 1; a point seen twelve hours ago has about 0.5 with the floor of 0.15 at 24 hours; a point older than 24 hours draws no arc; a point with no bots still draws its arc at minimum weight of 1; the output of an arc has no address-like field (asserted by its exact key list); an arc whose location equals the target draws nothing; a live event with no coordinates draws nothing; a repeated live event with the same last seen time draws nothing new; the cap keeps the 200 heaviest arcs.
- [ ] 1.6 Red: `tests/threats/live-arc-ttl.spec.ts` (new, fake timers): a live arc is present at 59 seconds and absent at 61 seconds; no timer remains after the last arc is removed.
- [ ] 1.7 Red: `tests/threats/globe-state.spec.ts` (new, pure function): a map with no points gives the empty state; a 404 gives the empty state; a network failure or 5xx gives the unavailable state; a malformed document gives the unavailable state; a valid map with points gives the ready state.
- [ ] 1.8 Red: `tests/threats/globe-fallback.spec.ts` (new, pure function): a failed canvas probe gives the list fallback with the top countries in order of count; a successful probe gives the canvas; `prefers-reduced-motion: reduce` gives `autoRotate` false and `animate` false, and no reduced motion gives both true.
- [ ] 1.9 Red: `tests/threats/globe-summary.spec.ts` (new, pure function): the summary states the number of locations, the number of live arcs and the three top countries, and states zero locations in the empty state; it contains no address-like string for a fixture that carries addresses.
- [ ] 1.10 Red: `tests/threats/globe-colors.spec.ts` (new, pure function): the token-to-canvas mapping gives one colour set for the light values and one for the dark values, and each token defined in `assets/css/tailwind.css` for the globe is present in both.
- [ ] 1.11 Red: `tests/threats/globe-section.spec.ts` (new, happy-dom, `// @vitest-environment happy-dom`): the section renders the heading, the caption, the summary, the credit and the fallback markup without the canvas component; the rendered text contains no address from the fixture; the canvas has `aria-hidden="true"`; the section has no live region.
- [ ] 1.12 Red: `tests/architecture/globe-lazy.spec.ts` (new): no file under `layers/threats` or `pages/threat-landscape` imports `d3-geo`, `topojson-client` or `world-atlas` statically, except `GlobeCanvas.client.vue`, which imports them only through `import()`; no `v-html` appears.
- [ ] 1.13 Red: `tests/threats/overview-order.spec.ts` (extended): the globe section comes after the lead and before the range chips; the target constant is defined in `pages/threat-landscape/index.vue` with the values 60.17 and 24.94; no API response is used for the target.
- [ ] 1.14 Red: `tests/i18n/message-keys.spec.ts` (existing) fails on the new globe keys until they exist in both `de.json` and `en.json`.
- [ ] 1.15 Verification (existing, stays green): `tests/seo/retired-rich-results.spec.ts`, `tests/architecture/threats-layer.spec.ts`, `tests/architecture/request-independent-render.spec.ts`.

## 2. Domain layer (green)

- [ ] 2.1 Extend `layers/threats/types.ts`: `lat` and `lon` (`number | null`) on bot rows, bot details and activity items; a `ThreatMap` type for the map document and its point type. Type-only exports.
- [ ] 2.2 Extend `layers/threats/utils/parseBots.ts` with the optional coordinate keys and the pair rule. Make 1.2 green.
- [ ] 2.3 Implement `layers/threats/utils/parseMap.ts` with the exact-keys style of 1.3. Make 1.3 green.
- [ ] 2.4 Add the map URL to `layers/threats/utils/urls.ts`. Make 1.4 green.
- [ ] 2.5 Implement `layers/threats/utils/globeArcs.ts` (arc builder, fading, weight, cap, dedupe by address internally, the output without address fields). Make 1.5 green.
- [ ] 2.6 Implement the live arc state as a pure reducer in `layers/threats/utils/globeLive.ts` (add, expire at `LIVE_ARC_TTL_MS` = 60 000, cap). Make 1.6 green.
- [ ] 2.7 Implement `layers/threats/utils/globeState.ts` (state from the map outcome). Make 1.7 green.
- [ ] 2.8 Implement `layers/threats/utils/globeFallback.ts` and the reduced-motion option function. Make 1.8 green.
- [ ] 2.9 Implement `layers/threats/utils/globeSummary.ts`. Make 1.9 green.
- [ ] 2.10 Implement `layers/threats/utils/globeColors.ts` (token to canvas colour, pure). Make 1.10 green.

## 3. Composables and components (green)

- [ ] 3.1 Implement `layers/threats/composables/useThreatMap.ts`: fetches the map after mount, refreshes every five minutes while visible, keeps the last good document on a failure, maps a 404 to the empty state. Tests: extend `tests/threats/` with fake timers and an injected fetch (no network).
- [ ] 3.2 Add the unfiltered stream subscription to `useActivityFeed.ts` (`onStreamBot`), removed on unmount. Test: no listener remains after unmount. Make 1.11's composition green.
- [ ] 3.3 Implement `layers/threats/components/ThreatGlobe.vue`: heading, caption, summary, credit, fallback markup, the `IntersectionObserver` trigger with a 200-pixel margin, and the dynamic import of the canvas. Make 1.11 green.
- [ ] 3.4 Implement `layers/threats/components/GlobeCanvas.client.vue`: the d3-geo orthographic projection on a 2D canvas with the land outline, the canvas probe, the reduced-motion option, the colour update on scheme change, render-error handling that switches to the list. No tooltips, no pointer handlers that open anything.
- [ ] 3.5 Make the land outline (`land-110m.json`) available from the site itself: bundled into the lazy chunk or under `public/threats/globe/`. Verification: it is inside the 250 KB gate and is not loaded from any external host.

## 4. Page, copy and dependency (green)

- [ ] 4.1 Change `pages/threat-landscape/index.vue`: the target constant (60.17, 24.94), the globe section after the lead and before the range chips. Make 1.13 green.
- [ ] 4.2 Add `d3-geo` and `topojson-client` as runtime dependencies and `world-atlas` for the data. Verification: `package.json` and the lockfile change in these dependencies only; the licence is MIT (check with `pnpm licenses ls`).
- [ ] 4.3 Add every new key to `i18n/locales/de.json` and `en.json`: the heading, the caption, the empty sentence, the unavailable text, the retry label, the canvas sentence, the summary sentences and the list labels. Make 1.14 green. The German wording is reviewed by a maintainer before release (manual).
- [ ] 4.4 Check that no existing key is left unused (`tests/i18n/unused-keys.spec.ts`).

## 5. Quality gates

- [ ] 5.1 Measure the lazy chunk: gzip size of the globe chunk without the texture. Verification: at most 250 KB gzip (the gate in `design.md` D2). If it is above the gate, stop, do not open the code pull request, and report to the maintainer with the option C of `design.md`.
- [ ] 5.2 Verify the initial JavaScript of `/en/threat-landscape` and `/de/threat-landscape` after `pnpm build` does not contain the globe library. Record the initial JavaScript size before and after the change; it must not grow by more than the size of this change's own components.
- [ ] 5.3 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`. Verification: all green. `pnpm quality` does not rise above `quality-baseline.json`, and the baseline is not edited.
- [ ] 5.4 Run `pnpm build` with `NODE_ENV=production` and `pnpm seo:check`. Verification: the build passes; the overview's HTML has no `application/ld+json` `FAQPage` node and no coordinate or address in the server-rendered HTML.
- [ ] 5.5 Lighthouse: run `pnpm seo:lighthouse` for the existing URL list, and additionally measure the overview with the same settings before and after. Verification: no score of the existing URL list drops below its threshold in `.lighthouserc.json`; the overview's performance score does not drop by more than 5 points against the measurement before this change.
- [ ] 5.6 Browser check (Playwright, against the preview build with fixtures injected in place of the API): at 360 pixels and at desktop width in light and dark mode; reduced motion on; WebGL disabled (the list fallback); the first screen shows the lead and the globe; no horizontal page scroll; no console error. Screenshots go to the code pull request.

## 6. Open the code pull request (implementation ends here)

- [ ] 6.1 Open the code pull request from a branch of `main` with the title `feat(threats): show bot sources on a globe`. The description follows the repository's pull request template if one exists (the repository has none at the time of writing; use the sections of recent threat pull requests), in English, from the reader's point of view, and includes the bundle measurements of 5.1 and 5.2, the Lighthouse results of 5.5, the screenshots of 5.6, and the status of the German translation review. It contains no file under `openspec/` and no session attribution line. Verification: CI (`build`, `quality`, `test`) is green, and `git diff --name-only origin/main` shows no path starting with `openspec/`.
