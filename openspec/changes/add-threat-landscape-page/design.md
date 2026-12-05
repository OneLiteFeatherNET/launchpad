## Context

The honeypot Lanius and its stats API Strix (changes `add-honeypot-server` and `add-stats-api`, repositories `Lanius` and `Strix`) produce one public JSON document with aggregates about scanners that reach a Minecraft server on the internet. This change adds the page that presents those aggregates on onelitefeather.net, with the method and the limits of the measurement.

Repository facts (launchpad, checked 2026-12-05):

- Nuxt 4 on Cloudflare Workers, one layer per domain under `layers/`, flat pages (`pages/about.vue`, `pages/join.vue`) served under the `prefix` i18n strategy (`/de/…`, `/en/…`). Both locales use the same slug for these pages.
- The edge caches `/en/**` and `/de/**` HTML for one hour with stale-while-revalidate (`routeRules`, `cloudflare-cdn-cache-control`). `/api/**` is `no-store`. Architecture tests forbid `route.query`, cookies and request headers in `pages/`, `layouts/`, `layers/`, `app.vue`, `error.vue`, `plugins/` and `composables/`.
- No charting library is a dependency, and AGENTS.md forbids new dependencies without a justification. No Content Security Policy is configured.
- There is a precedent for server-side data in `layers/opencollective` (`useAsyncData` with `server: true` through `/api/opencollective`). Its fallback values are rendered into the cached HTML.
- Dependencies available at runtime: Vue, Nuxt, `@fortawesome`, `better-sqlite3`, `h3`, `ufo`, `posthog-js`. `zod` is a development dependency only.
- Material Design 3 tokens are generated into `assets/css/tailwind.css` (`scripts/md3-tokens.mjs`); contrast is tested in `tests/design-system/contrast.spec.ts`.

## Goals / Non-Goals

**Goals**

- A public page in German and English that shows the honeypot figures for the last 24 hours, 7 days or 30 days: totals, a time series, the rankings of countries, client brands, commands, protocol versions and payload kinds.
- The page states what the figures are and are not: one honeypot, rate limits, outages, best-effort unique sources, and no personal data shown.
- Every state is designed: loading, ready, empty, unavailable, and partially available (for example `uniqueSources` is `null`).
- Accessible charts (a text alternative for every chart) and no new runtime dependency.

**Non-Goals**

- A charting library, interactive zoom or tooltips.
- Per-address, per-user or per-chat information of any kind.
- Real-time updates; the API is cached for five minutes anyway.
- Alerting, dashboards for operators, or publishing the raw telemetry.
- Changes to the honeypot or Strix APIs; they are fixed by their own changes.

## Decisions

### 1. Client-side fetch of the Strix document

**Context and problem:** the page can read the statistics in the browser after load, or on the server while the HTML is rendered.

**Decision drivers:**

- The HTML of `/en/threats` is cached at the edge for one hour. Anything rendered on the server, including an outage message, an empty state or a stale value, is cached and indexed for that hour.
- Architecture rules forbid per-request input in cached renders, and the response of the stats API depends on time.
- The statistics are for people who read the page, not for search engines; the method text carries the indexable content.

**Considered options:**

- **A. Client-only fetch of the Strix document in the browser** (`useFetch` with `server: false`). Chosen.
- **B. Server-side fetch in the render through a Nitro route**, following the opencollective precedent. The statistics and any failure are frozen in the cached HTML.
- **C. Server-side fetch in the render with the error state answered as `503`.** Avoids caching failures, but a failed fetch would replace the whole page and cannot show the static method text.

**Decision:** A.

**Consequences:**

- Browsers call `api-lanius.onelitefeather.net` directly. Strix's CORS allowlist must include the website origin (Kubernetes-FLUX `add-minecraft-honeypot`, `STRIX_ALLOWED_ORIGINS`). Local development needs `http://localhost:3000` in that list.
- The initial HTML contains the explanation and an explicit loading state, but no figures. Users without JavaScript see the explanation only.
- The opencollective pattern (fallback values in cached HTML) is not repeated.

### 2. Charts as inline SVG components

**Decision drivers:** AGENTS.md forbids new dependencies without a justification; the data is small (at most 30 points per series and 10 bars per ranking); accessibility needs a text alternative anyway.

**Considered options:**

- **A. Small SVG components** for the time series (area with axis labels) and horizontal bar lists. Chosen.
- **B. A charting library** (for example uPlot or Chart.js). Adds a runtime dependency and a bundle cost for two chart shapes.

**Decision:** A. Path and scale calculations are pure functions and are unit tested.

**Consequences:** no zoom and no tooltips; each chart has a visually hidden table with the same values and an `aria-label`.

### 3. Route, navigation and the release gate

**Decision:**

- The page is `pages/threats.vue`, served as `/en/threats` and `/de/threats`, with the same slug in both locales (as `about` and `join`).
- The navigation entry is added to `layers/navigation/navItems.ts`, in the code pull request. The code can wait on `main` because only the release pull request deploys.
- The release pull request is merged only when the gate passes: the Strix public route is live (Kubernetes-FLUX pull request 2, `feat(products): publish the honeypot statistics`) and the public data has been collected for at least 14 days.

**Consequences:** the code can be reviewed and merged earlier than the release. The release timing is the only switch, so no feature flag is needed.

### 4. Runtime validation of the Strix document

**Context and problem:** the page must not render a response that does not match the contract, and the document must not carry fields that are not in the contract (for example an address or a username).

**Considered options:**

- **A. Hand-written type guard** in `layers/threats/utils/`. It rejects unknown top-level keys, wrong types, unknown ranges and top lists longer than 10. Chosen.
- **B. `zod` at runtime.** Its only use today is development; moving it to runtime adds a dependency to the Worker bundle.

**Decision:** A. The fixtures in `tests/threats/fixtures/` are live responses, so the guard is checked against the real contract.

**Consequences:** the contract types are written twice (Strix and launchpad). The tests keep them aligned.

### 5. The range is component state, not a query parameter

**Context and problem:** a range such as `?range=30d` would be a natural link, but the edge cache key includes the query string, and `route.query` is forbidden in the cached renders.

**Decision:** the range selector is local component state, with `7d` as the default. It is not in the URL.

**Consequences:** no deep link to a range. The method text states the default and the three ranges.

### 6. Presentation of each state

**Decision:** one pure function turns the request state into a view state:

- **loading:** a skeleton of the tiles and charts;
- **ready:** the figures;
- **empty:** every total is zero for the range; the copy says that no data exists yet in this period;
- **unavailable:** a network error, an HTTP error or a document that fails the guard; the copy explains the problem and offers a retry;
- **partial:** `uniqueSources` is `null`; that tile shows "not available", and the rest of the page is unchanged.

The freshness text ("updated 3 minutes ago") is computed from `generatedAt` with an injected clock, so tests do not depend on the time of day.

### 7. Honest copy

**Decision:** the page publishes the method and the limits next to the figures: one honeypot, not the whole internet; a source above the firewall limits is cut off and counted less; outages create gaps; a scanner is not an attacker; unique sources are a best-effort figure that may be unavailable; no address, username or chat text is shown. Country and ASN data come from DB-IP Lite (CC BY 4.0), and the attribution is on the page.

**Consequences:** the German and English texts need a review by a maintainer before the release gate.

## Risks / Trade-offs

- **Strix unavailable or CORS wrong.** The page shows the unavailable state for every visitor. Mitigation: the state is explicit and tested; the CORS allowlist is checked in the live check.
- **Client-only figures.** Crawlers do not see the numbers. Mitigation: the copy and the method are indexable, and the numbers are not the page's purpose for search.
- **Privacy wording.** The notice describes retention and data categories. Mitigation: the maintainer reviews the text before the gate.
- **Code and release drift.** The code can sit on `main` for weeks before the release. Mitigation: the release pull request is the gate; the code pull request is rebased before release.

## Migration Plan

1. Merge the proposal (`docs(openspec): propose add-threat-landscape-page`).
2. Pass gate A (Strix public route live) and gate B (14 days of public data); record the evidence.
3. Merge the code pull request `feat(threats)` to `main`. The page is not yet live.
4. Merge the release-please release pull request. Deploy follows the release.
5. Live check of both locales, the sitemap, the cache rules and the browser states.

**Rollback:** revert the release (Cloudflare Workers keeps earlier versions) or remove the navigation entry and the page in a follow-up release.

## Open Questions

1. Whether the 30-day range should be hidden until 30 days of data exist (currently shown, with the empty state).
2. Whether the `topCommands` ranking should show `other` as a bar (currently yes, with its meaning in the copy).
3. The length of gate B: the brief allows one to two weeks. This design uses 14 days (the upper end), so that a full weekly pattern is in the data before the release.
4. The privacy notice wording and whether it belongs to the existing privacy page under `content/law`.
