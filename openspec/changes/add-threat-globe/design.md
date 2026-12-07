## Context

The overview of the threat landscape page reads the Strix API in the browser: statistics for the ranges, the bot list and its detail, and a live stream of bot events at `GET /v1/activity/stream` (Server-Sent Events). `useActivityFeed` owns the stream connection for the feed; `useLiveStream` falls back to polling when the stream fails or is missing.

Strix can now name a location per bot only after the change `add-bot-coordinates`: the bot rows, the bot detail and the activity items get `lat` and `lon`, and a new endpoint `GET /v1/map?range=24h` lists the locations of the last 24 hours. Until that change is deployed, no row carries coordinates.

Repository facts (launchpad, checked 2026-12-06):

- `AGENTS.md`: no render reads `route.query`, cookies or request headers; `tests/architecture/request-independent-render.spec.ts` enforces it; `v-html` is an error in the threat paths; new dependencies need a justification.
- `layers/threats/utils/contract.ts` provides `hasKeys(value, required, optional)`, `hasExactKeys`, `isNullableText`, `isCount` and `listOf`. Every parser rejects the whole document on one mismatch.
- `parseBots.ts` already treats the identity and traffic fields as optional keys (`SESSION_OPTIONAL_KEYS`, `BOT_OPTIONAL_KEYS`). The same mechanism carries `lat` and `lon`.
- The stats document carries `topCountries`; the page already fetches it, so a text fallback needs no new request.
- `useLiveStream` listens for `bot` events; each carries a bot row, parsed by `parseBotSummary`.
- `.lighthouserc.json` lists `/en`, `/de`, the blog and BlueMap, not the threat pages. The SEO workflow runs Lighthouse on the URL list only.
- `add-security-headers` introduces a report-only Content Security Policy. No enforced policy exists yet.
- No WebGL-based or charting library is a dependency today (`add-threat-landscape-page` D4 keeps it that way for charts).

## Goals / Non-Goals

**Goals**

- A globe at the top of the overview that shows where the bots are, live and over 24 hours, without showing any address.
- A globe that does not cost the first load: a separate chunk, fetched when the section becomes visible.
- Parsers that accept the new optional coordinates today, and reject any malformed `/v1/map` document, with the same strictness as every other parser.
- Every state designed: no coordinates yet, no canvas, reduced motion, outage, loading.
- The same information in text for screen readers.

**Non-Goals**

- City or country labels on the globe; a tile map; clicking arcs; a second globe on another page.
- Any change to Strix. Its contract is in `add-bot-coordinates`; this change reads it.
- Server-side rendering of any location. The HTML carries no coordinates and no address.

## Decisions

Each decision follows the MADR 4.0 shape used in `add-threat-landscape-page/design.md`: context, drivers, options, outcome, consequences.

### D1. Two data sources: the live stream for new sessions, `/v1/map` for 24 hours

**Context and problem statement:** the globe should move with the live feed, and it should show where the last day's traffic came from, including sources that have been quiet for an hour.

**Decision drivers:**

- A quiet honeypot still shows the last 24 hours.
- Live sessions appear within seconds, as the feed does.
- The browser should not compute 24-hour locations from the bot list, which is paged and filtered.

**Considered options:**

- **A. Only `GET /v1/map?range=24h`, polled.** Simple, but nothing moves between polls.
- **B. Only the live stream.** Empty after a quiet period, and it cannot show 24 hours.
- **C. Both: the stream for arcs that last about a minute, and the map for fading arcs that last 24 hours.** Chosen.

**Decision outcome:** C. Each live `bot` event with coordinates draws one arc for `LIVE_ARC_TTL_MS` (60 seconds). Each point of the map draws one arc whose opacity falls linearly from 1 (seen now) to a floor of 0.15 (seen 24 hours ago). A point whose `lastSeen` is older than 24 hours is dropped. Weight is the bot count: a point or live row with more bots draws a thicker arc. The arc set is capped at 200 arcs; beyond that the lowest weights are dropped.

**Consequences:**

- The arc builder is a pure function of (live events, map points, now, target). It takes the clock as a parameter, so the tests need no timers beyond fake ones.
- A live event repeated with the same `lastSeen` draws nothing new; the builder dedupes by address internally and never exposes the address.

### D2. Library: d3-geo on a 2D canvas (amended from globe.gl)

**Context and problem statement:** the maintainer asked for a 3D globe with arcs and points, and a comparably small alternative if one exists. The library is a new runtime dependency, so it needs a justification (`AGENTS.md`).

**Decision drivers:**

- Arcs and points out of the box, with weight, colour and altitude per arc.
- Size of the lazy chunk, and whether it can stay out of the first load.
- Licence compatible with the repository (MIT or comparable).
- Works without an external texture or script: the land outline comes from data the site serves itself (no CDN texture).
- Canvas 2D is the drawing surface: no WebGL, no three.js, so the fallback is a text list for browsers without canvas or without JavaScript.

**Considered options:**

- **A. globe.gl** (npm `globe.gl`, MIT, 2.46.2; built on three.js and `three-globe`). Arcs, points, auto-rotation, pointer control. **Rejected after measurement:** the lazy chunk (globe.gl with the whole of three.js it bundles, no texture) is 2,047,787 B raw and **569,332 B gzip** (gzip -9), above the 250 KB gate by more than twice. The umbrella bundle cannot be trimmed to the globe's parts.
- **B. three-globe** (npm, MIT, 2.45.x). The same rendering core without the convenience layer. Same three.js weight; rejected with A, because it draws with WebGL and the chosen option needs no WebGL at all.
- **C. An orthographic globe on a 2D canvas with d3-geo** (npm `d3-geo`, ISC; `topojson-client`, ISC; land outlines from `world-atlas` `land-110m.json`, public domain). No WebGL and no three.js. The sphere, graticule and land outline are drawn with `d3.geoOrthographic` (`clipAngle` 90, so the back side is hidden); arcs are great circles from `d3.geoInterpolate`, drawn with a travelling head for live arcs. Canvas rather than SVG so that 200 moving arcs stay smooth. **Chosen.**
- **D. A static image with markers.** Cheapest, but no arcs and no motion; does not meet the request.

**Decision outcome:** C. The maintainer chose it after the measurement of option A. The code pull request measures the gzip size of the lazy chunk (d3-geo, topojson-client and the land data, without any texture). **Gate, unchanged:** the lazy chunk must be at most 250 KB gzip and must not appear in the initial JavaScript of `/en/threat-landscape` or `/de/threat-landscape`. If the gate fails, the code pull request is not opened and the design is amended again.

**Consequences:**

- Runtime dependencies added: `d3-geo` and `topojson-client`. `world-atlas` supplies the land outline `land-110m.json`; the file is either bundled into the lazy chunk or served self-hosted from `public/`. Its size is part of the same gate.
- No texture image is used: the sphere is a flat canvas fill and the land is a vector outline.
- No CDN script or data is loaded.

### D3. Loading: a client-only chunk, imported when the section becomes visible

**Context and problem statement:** the globe is the heaviest thing on the page, and most visitors read the text first. The initial bundle and the Lighthouse scores must not regress.

**Decision drivers:**

- No globe code in the initial bundle or in the server-rendered HTML.
- The chunk loads only when the section is on screen, or when the visitor would see it soon.
- Without IntersectionObserver the chunk loads after mount.

**Considered options:**

- **A. Load on mount.** Simple; costs the chunk on every visit.
- **B. Load when the section intersects the viewport, with a margin of 200 pixels.** Chosen.
- **C. Load on the first user interaction.** Hides the globe from anyone who only reads.

**Decision outcome:** B. `ThreatGlobe.vue` renders the heading, the summary and the fallback markup at once, and starts an `IntersectionObserver`. On the first intersection it dynamically imports the client-only canvas component (`GlobeCanvas.client.vue`), which imports globe.gl. The import happens once; the canvas then receives the arc set through props. The server render contains no `import` of the library.

**Consequences:**

- Lighthouse on the overview is measured before and after; the change must not lower the performance score (the overview is not in the current URL list, so the code pull request adds it to the measurement without changing `.lighthouserc.json` thresholds).
- An architecture test forbids a static import of `d3-geo`, `topojson-client` or `world-atlas` outside `GlobeCanvas.client.vue`.

### D4. One stream connection for the feed and the globe

**Context and problem statement:** the feed owns the stream connection. A second `EventSource` would double the connections per visitor and the server load.

**Considered options:**

- **A. A second `EventSource` for the globe.** Simple wiring; doubles the connections.
- **B. The page creates one stream owner and passes its `bot` events to both the feed and the globe.** The feed keeps its filters; the globe receives unfiltered events. Chosen.
- **C. The globe reads the feed's rows.** The feed is filtered and fixed to ten rows, so the globe would show only what the feed shows.

**Decision outcome:** B. `useActivityFeed` exposes a subscription for unfiltered `bot` events (`onStreamBot`), and the globe's composable registers one. Failure and polling behaviour stay in `useLiveStream`; without a stream the globe still gets the 24-hour arcs from the map.

**Consequences:**

- The subscription is removed on unmount; the test checks that no listener remains after unmount.

### D5. Fallbacks, reduced motion and the text alternative

**Context and problem statement:** a globe is decoration for many visitors, and a measurement for others. Both need the same facts, and some visitors cannot run it.

**Decision outcome:**

- **No coordinates yet (empty).** The globe shows the target and a sentence: no source locations in the last 24 hours yet. No error.
- **`/v1/map` returns 404.** Read as "not yet available": the same empty state. Any other failure (network, 5xx, malformed document) shows the unavailable state with a retry, and the rest of the overview is unaffected.
- **No canvas or no JavaScript.** The canvas is 2D and needs no WebGL. Without JavaScript, or where the canvas cannot be created, the globe is replaced by a list of the top source countries from `topCountries`, with their counts, and a sentence that the view needs a canvas. The heading, the caption, the sentence about the fallback and the summary's fixed words are in the server-rendered HTML. The countries and the numbers are filled in the browser after mount, because the cached HTML carries no figure (`AGENTS.md`).
- **`prefers-reduced-motion: reduce`.** No auto-rotation, no arc animation, no fly-in. Arcs are drawn at their final opacity, and a change is a plain update.
- **Screen readers.** A text summary sits under the heading and is always present (not only in the fallback): the number of source locations in the last 24 hours, the number of live arcs, and the top three countries. The canvas has `aria-hidden="true"` because it carries no information that the summary does not.
- **Drawing.** The arcs are great circles on the visible hemisphere only; the back side is clipped by the projection (`clipAngle` 90). A live arc draws a travelling head along its path while it stays; a 24-hour arc is drawn whole.
- **Keyboard.** The globe is not interactive (no tooltips, no clicks), so there is nothing to focus.

**Consequences:**

- The arc builder and the summary are pure functions; the fallback choice is a pure function of the canvas probe and the media query.

### D6. Colours from the theme tokens

**Context and problem statement:** the canvas needs hex or RGB values; the page uses tokens that switch between light and dark mode (`light-dark()` in `assets/css/tailwind.css`).

**Decision outcome:** `GlobeCanvas.client.vue` reads the colours it needs (`--color-primary`, `--color-on-surface-variant`, `--color-surface`) from the computed style of the section on mount and again whenever the colour scheme changes (`matchMedia('(prefers-color-scheme: dark)')` change event and the `data-theme` attribute of `<html>`). The mapping from token values to canvas colours is a pure function that is tested for both schemes. No colour literal is added to the globe code.

### D7. Contract: optional coordinates, strict `/v1/map`

**Context and problem statement:** the page rejected unknown fields once already (2026-12-06). The rollout must not repeat that: the page must accept the new optional fields before Strix sends them, and must still reject anything unknown.

**Decision outcome:**

- **Bot rows, bot details and activity items** accept `lat` and `lon` as optional keys (added to the optional-key lists, as the identity fields already are). A coordinate is a finite number from -90 to 90 (`lat`) or -180 to 180 (`lon`), or `null`. Exactly one of the two being present (a number, the other `null`) is a contract violation: reject.
- **Unknown keys** are still rejected on every row, detail and item.
- **`/v1/map`** uses the exact-keys style: the document has exactly `generatedAt`, `range`, `points`; `range` is `24h`; each point has exactly `lat`, `lon`, `bots`, `sessions`, `lastSeen`; `lat` and `lon` are finite numbers in range and not `null` (Strix never sends null points); the number of points is at most 500. A document that fails is rejected as a whole.
- **Rounding.** The parser accepts any finite number in range; the one-decimal rounding is Strix's promise and the globe does not rely on it.

**Consequences:**

- Until Strix deploys `add-bot-coordinates`, the optional keys are absent and the globe shows the empty state.
- A Strix change that adds a field outside this list will break the parsers again. The rule stays: a new Strix field requires a launchpad release first, and this is written into the rollout order.

### D8. Privacy and attribution

**Decision outcome:**

- The globe receives coordinates only. No address is part of an arc, a point, the DOM of the globe or a tooltip; the globe has no tooltips.
- The map and the stream are read by the browser. The cached HTML carries no location.
- The DB-IP credit (CC BY 4.0) is shown directly under the globe with the existing credit component.
- A test renders the section with a fixture that contains addresses and asserts that no address string appears in the section's text or attributes.

## Rollout order (the one that matters)

1. Merge the proposal pull request, then the code pull request.
2. Release launchpad (the release-please tag). The page is live with the optional keys and the `/v1/map` parser. Strix has no coordinates yet: the globe shows the target and the empty state.
3. Verify live: the overview renders, the globe shows the empty state, no console error, `/v1/map` answers `404` or the empty document.
4. Deploy Strix `add-bot-coordinates`. Only now do rows carry coordinates and the map has points.
5. Verify live: arcs appear, the live arcs move with the feed, reduced motion stops them, and the credit is visible.

Steps 2 and 3 must be complete before step 4. The reverse order breaks the page for every visitor, because the parsers reject the new fields.

## Risks

- **Bundle size.** The first library (globe.gl) exceeded the gate at 569 KB gzip. Option C is expected to be far smaller; the measurement is still part of the code pull request.
- **Land data weight.** `land-110m.json` may need simplification or a subset. Mitigation: it is inside the same gate, and only the land outline is used.
- **Coordinates are approximate.** A bot's location is a city-level guess from a database, not a fact. Mitigation: the text says "approximate" in the caption; no city names are shown.
- **Canvas failures.** A 2D context can be refused, or drawing can fail. Mitigation: the probe creates the context and the drawing catches errors; a failure switches to the list.
- **Mobile performance.** Two hundred arcs on a phone can drop frames. Mitigation: the arc cap of 200 and a check at 360 pixels in the browser task.

## Migration Plan

None. The change adds a section and optional keys. A rollback removes the section and leaves the parsers in place, which still accept the optional keys.
