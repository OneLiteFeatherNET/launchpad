## Context

The honeypot Lanius and its API Strix (changes `add-honeypot-server` and `add-stats-api`, repositories `Lanius` and `Strix`, plus the addendum of 2026-12-05 to the honeypot contract) record every connection that reaches a Minecraft server address. Strix serves public JSON: aggregates for the overview, and since the addendum a per-bot view (`/v1/bots`, `/v1/bots/{ip}`) and a live feed (`/v1/activity`). This change adds the pages that present them on onelitefeather.net, with the method and the limits of the measurement.

Repository facts (launchpad, checked 2026-12-05):

- Nuxt 4 on Cloudflare Workers, one layer per domain under `layers/`, flat pages (`pages/about.vue`, `pages/privacy.vue`) and nested routes (`pages/team/[slug].vue`, `pages/blog/[...slug].vue`) served under the `prefix` i18n strategy (`/de/…`, `/en/…`).
- The edge caches `/en/**` and `/de/**` HTML for one hour with stale-while-revalidate (`routeRules`, `cloudflare-cdn-cache-control`). `/api/**` is `no-store`. `server/plugins/error-response-headers.ts` sets `no-store` and `X-Robots-Tag: noindex` on every status 400 and above, so an error response is never cached. Architecture tests forbid `route.query`, cookies and request headers in cached renders.
- `pages/privacy.vue` is the privacy notice. It is German, hard-coded, has the date "Stand: 31. Mai 2025" and is served at `/de/privacy` and `/en/privacy` with `noindex`. `content/law/` holds only the imprint.
- Date formatting follows the rule in `layers/base/utils/formatDate.ts`: `formatInstant` formats a real instant in Europe/Berlin, `formatCalendarDate` formats calendar dates in UTC. No formatting without an explicit zone.
- No `v-html` appears in `layers/` or `pages/` today. The ESLint configuration sets only `vue/multi-word-component-names` explicitly.
- No charting library is a dependency, and AGENTS.md forbids new dependencies without a justification. No Content Security Policy is enforced (report-only only).
- Runtime dependencies include Vue, Nuxt, `h3` and `ufo`. `zod` is a development dependency only.

## Goals / Non-Goals

**Goals**

- A public section in German and English with three views: the overview (totals, time series, rankings, live feed), the bot list (filters, sorting, pagination) and the bot detail (what the bot did, how, and when it was last online).
- Bot-supplied text is shown as escaped plain text, never as HTML or as a link, and long values wrap.
- Every state is designed: loading, ready, empty, unavailable, partial (a tile without a value) and not-found.
- Detail pages are not indexed; the overview and the list are.
- The page states what the figures are and are not: one honeypot, rate limits, outages, a scanner is not an attacker, and no passwords are recorded.
- Accessible charts (a text alternative for every chart) and no new runtime dependency.

**Non-Goals**

- A charting library, zoom or tooltips.
- Push updates. The feed polls.
- Alerting, operator dashboards, raw telemetry downloads, or any verdict about an address, a country or a person.
- Changes to the honeypot or Strix APIs. They are fixed by their own changes; this change reads what they publish.

## Decisions

Each decision is recorded in the MADR 4.0 shape: context, drivers, options, outcome and consequences. Decisions D1 to D3 and D6 to D7 are about the web pages; D4 and D5 are about rendering; D8 is the privacy basis.

### D1. Browser-side fetch of all honeypot data

**Context and problem statement:** the pages can read the Strix documents in the browser after load, or on the server while the HTML is rendered.

**Decision drivers:**

- The HTML of `/en/threat-landscape/...` is cached at the edge for one hour. Anything rendered on the server, including an outage, an empty state, a stale value or an address, is cached and shared for that hour.
- The feed must be fresh, and the detail page's "last seen" must not be an hour old.
- Architecture rules forbid per-request input in cached renders.

**Considered options:**

- **A. Browser-side fetch (`useFetch` with `server: false`)** for the overview, the list, the detail and the feed. Chosen.
- **B. Server-side fetch in the render through a Nitro route**, following the opencollective precedent. Statistics, addresses and failures are frozen in the cached HTML.
- **C. Hybrid:** the overview's aggregates on the server, the list and the feed in the browser. Splits the rules for little gain, because the overview is also refreshed.

**Decision outcome:** A.

**Consequences:**

- Browsers call `api-lanius.onelitefeather.net` directly. Strix's CORS allowlist must include `https://onelitefeather.net`, and local development needs `http://localhost:3000` (Kubernetes-FLUX `STRIX_ALLOWED_ORIGINS`).
- The initial HTML contains the explanation and a loading state, but no figures and no addresses. Users without JavaScript see the explanation only. Crawlers index the method text and the page structure; the list rows are not in the HTML.
- A cache entry exists for every bot detail path that is requested. Anyone can request arbitrary addresses, so the edge cache holds one small shell per path. This costs cache space only, and the shell carries no data. Mitigation: the detail pages are `noindex` and the cache rule is unchanged.

### D2. Routing of the bot detail page

**Context and problem statement:** the detail page is `/<locale>/threat-landscape/bots/<ip>`. For an unknown address the API answers 404. The question is where that answer is turned into a page, and whether the HTTP status of an unknown address can be 404.

**Decision drivers:**

- The shell is cached per path for an hour; a status 404 for an address must not be cached as a 200 for another time.
- The "last seen" value must be current on each visit.
- The Worker must not multiply requests to Strix, especially for random addresses that nobody has seen.
- Error responses are never cached by the existing plugin, so a server-side 404 is safe.

**Considered options:**

- **A. Dynamic route with client-side fetch.** `pages/threat-landscape/bots/[ip].vue` validates the path segment as an IP address, requests `/v1/bots/{ip}` in the browser, and shows a not-found state for 404 or for a non-IP segment. The HTTP status of the shell is 200 with `noindex`. Chosen.
- **B. Dynamic route with a server-side existence check.** A server middleware calls `/v1/bots/{ip}` before rendering and answers 404 for unknown addresses. The check runs on every cache miss, so each random address costs a Strix request, and a Strix outage would turn every bot page into an error.
- **C. Server-side render of the bot data.** The data is embedded in the cached HTML. The "last seen" value would be up to an hour old, and the address appears in the cached HTML.

**Decision outcome:** A. The page is the detail view of a live source; B would add a server dependency and an amplification path for little gain, and C contradicts D1.

**Consequences:**

- For an unknown address the HTTP status is 200 and the page says "not found". Search engines do not index it because of `noindex`. This deviates from a strict 404 status; the maintainer confirms the trade-off (proposal, open questions). Option B stays available as a follow-up if the maintainer wants the status.
- The path segment is validated before the request. A non-IP segment shows not-found without a request. IPv6 addresses are encoded with `encodeURIComponent` when they are put into a path.
- The API answers 400 for a segment that is not an address; the page treats 400 and 404 the same way.

### D3. Live freshness and the polling interval

**Context and problem statement:** the feed must look live without overloading the API or the browser. The Strix list endpoints are cached for 60 seconds.

**Decision drivers:**

- A poll faster than the server cache returns the same answer.
- A hidden tab must not keep polling.
- A failed poll must not blank the page.

**Decision outcome:**

- The feed on the overview polls `/v1/activity?limit=50` every 60 seconds while the document is visible. Polling pauses when the document is hidden and runs once immediately when it becomes visible again.
- The statistics of the overview are fetched on load and when the range changes. They are not polled. The bot list and the bot detail are fetched on load and when the user changes a filter, sort, or requests the next page.
- A failed poll keeps the last successful entries and shows the time of that success. The unavailable state appears only when no successful response exists yet, and it offers a retry.
- Timers and the visibility check are injected into the polling function, so tests use a fake timer and never wait.

**Consequences:** the feed is at most about 60 seconds behind the API, and the API's own cache adds up to 60 seconds. The page states "updated at" so a reader can judge the age. No WebSocket or server-sent events are needed.

### D4. Rendering untrusted text in Vue

**Context and problem statement:** usernames, chat text, commands, server addresses and client brands are sent by the attacker. They must never run as markup, and they must never turn into a link, because a bot's text could point readers to an address of its choice.

**Decision drivers:**

- Vue escapes `{{ }}` interpolation. `v-html`, `innerHTML` and `href` bindings are the ways a value becomes markup or a link.
- The rule must be enforced by a tool, not by memory, and must hold for every new component.

**Considered options:**

- **A. A single chokepoint component `BotText.vue`** that renders one bot-supplied string with text interpolation only, replaces control and bidirectional-override characters by a visible form, and applies a wrapping class. Every place that shows bot text uses it. Plus an ESLint rule and tests. Chosen.
- **B. A sanitiser (DOMPurify or similar)** that keeps some markup. Adds a dependency, and the page never needs markup.
- **C. Escaping by convention** in each component. Relies on review, and fails silently.

**Decision outcome:** A.

**Rules, enforced:**

- Bot text is rendered only through `BotText`, and only as an interpolated string. No `v-html`, no `innerHTML`, no `outerHTML`, no `insertAdjacentHTML`, no `dangerouslySetInnerHTML` in `layers/threats/` or `pages/threat-landscape/`.
- `vue/no-v-html` is set to `error` for `layers/threats/**` and `pages/threat-landscape/**` in `eslint.config.mjs`, so the rule does not depend on the recommended preset.
- No bot field appears in an `href`, `to` or `src` binding. The only link built from data is the detail link, built by a helper from a validated address.
- Control characters (C0, C1, DEL) and bidirectional overrides (U+202A to U+202E, U+2066 to U+2069) are shown in a visible form, so they cannot reorder the text of a row.
- Long values are broken inside their container, so the page never scrolls horizontally. The wrapping class breaks tokens without spaces.

**Consequences:** the rules are tested in three ways: a static architecture test over the source files, a runtime test of `BotText` in happy-dom (a markup string stays text, a URL is not linked, the control characters are visible), and the ESLint rule in CI.

### D5. Time values

**Context and problem statement:** the pages show "last seen" and session times. The repository's rule is to format instants in Europe/Berlin and calendar dates in UTC, and to avoid any formatting without an explicit zone.

**Decision outcome:**

- Absolute times use `formatInstant` from `layers/base/utils/formatDate.ts` (Europe/Berlin).
- Relative times ("2 hours ago") are computed by a pure function from the current time, which the caller injects, and formatted with `Intl.RelativeTimeFormat` in the page locale. No zone is involved in a duration.
- Times are computed in the browser after the data arrives. The server renders no time value, so the server and the browser never disagree, and hydration cannot mismatch.

**Consequences:** the tests inject the clock and the locale and do not depend on the time of day or the machine's zone.

### D6. Range and list filters are component state

**Context and problem statement:** a link such as `?range=30d` or `?stage=payload&sort=sessions` would be natural. The edge cache key includes the query string, and `route.query` is forbidden in cached renders.

**Decision outcome:** the range selector, the list filters, the sort and the page cursor are local component state. The overview range defaults to 7 days, the list to last seen, newest first. Only the address appears in a URL, as the path of the detail page.

**Consequences:** a filtered list cannot be linked. The method text states the defaults and the three ranges.

### D7. Indexing and the sitemap

**Context and problem statement:** the maintainer wants lists of addresses kept out of search engines per address, while the overview and the list stay indexable.

**Decision outcome:**

- The overview and the bot list carry a meta description and are indexable. They are listed in the sitemap in both languages with their alternates.
- Bot detail pages set `robots: 'noindex, follow'` through `usePageSeo`, and `routeRules` gives `/en/threat-landscape/bots/*` and `/de/threat-landscape/bots/*` the same robots value, like the imprint and the privacy page.
- `sitemap.exclude` in `nuxt.config.ts` contains `/*/threat-landscape/bots/*`. A single-segment pattern matches an address and not the list itself. A test reads the built sitemap and checks both facts.

**Consequences:** the indexable text is the method text, the explanation and the page structure, because the figures and the rows arrive in the browser (D1).

### D8. Privacy and legal basis

**Context and problem statement:** publishing source addresses processes personal data, and the notice must say why and how long. The notice lives in `pages/privacy.vue`.

**Legitimate interest, balancing note:**

- Purpose: protecting the network and its players against automated attacks, and researching them. The data concerns connections to a server that is open to the public.
- Necessity: the honeypot is the only measurement of what reaches a public address. Aggregates alone do not show whether one source repeats its attempts or what it does.
- Impact on the people concerned: a source address may belong to a person whose machine is compromised. The page therefore states that a listed address is the source of a scan, not a verdict, shows no data beyond what the honeypot received, records no passwords, and removes an address on request.
- Expectation: the address is stated to the server by the connecting client; the publication is a measure of the operator's own honeypot, announced in the notice.
- The maintainer reviews this note and the text before the release pull request is merged.

**Decision outcome:**

- The honeypot section in `pages/privacy.vue` states the purpose, the basis Art. 6(1)(f) GDPR, the data categories, the retention (events and sessions 365 days, bot records while sessions exist), the right to object under Art. 21 GDPR and the contact for removal.
- Removal deletes the address's events, sessions and bot record. Strix keeps a suppression list for the address, so that the ingester does not re-import events from the seven-day log window.
- The "Stand" date of the notice is updated in the same change. The English route serves the German text, as it does today.

**Consequences:** the notice becomes the reference for the removal process; the Strix change must implement the suppression list (proposal, dependencies).

### D9. Layer, pages and routes

**Decision outcome:**

- A new domain layer `layers/threats`, with `types.ts` (type-only exports), `utils/` (guards and pure functions), `composables/` (fetch and polling), `components/`, and an `index.ts` that exports only the composables and types the pages use.
- Pages are `pages/threat-landscape/index.vue` (overview), `pages/threat-landscape/bots/index.vue` (list) and `pages/threat-landscape/bots/[ip].vue` (detail). Pages are the orchestrators that combine the layer with the base layer.
- `AGENTS.md` gains `threats` in the layer list and a note on the browser-side fetch in its caching section.
- The public API base is `runtimeConfig.public.threatsApiBase`, overridden by `NUXT_PUBLIC_THREATS_API_BASE`.

### D10. Runtime validation of the Strix documents

**Context and problem statement:** the page must not render a response that does not match the contract, and a document must not carry fields the contract does not have. The contract is the honeypot contract with its addendum.

**Decision outcome:** hand-written type guards in `layers/threats/utils/`: one for the statistics document, one for the bot list, one for the bot detail, one for the activity feed. Each rejects unknown keys, wrong types, unknown ranges, more than ten ranking entries, more than five usernames and more than twenty sessions. Non-string text is rejected. `zod` stays a development dependency, because it would add to the Worker bundle.

**Fixtures:** the tests use hand-made fixtures shaped after one live response each. They use only documentation addresses (RFC 5737 IPv4 and RFC 3849 IPv6), example usernames and example text. No live address, username or text is committed. A test checks that every fixture address is from a documentation range.

**Consequences:** the contract types are written in Strix and in launchpad; the fixtures and the guard tests keep them aligned.

### D11. Charts as inline SVG

**Decision outcome:** small SVG components for the time series and horizontal bar lists. Path and scale calculations are pure functions and unit tested. Each chart has a visually hidden table with the same values and an `aria-label`. No zoom, no tooltips.

## Risks / Trade-offs

- **Publication of third-party addresses.** A listed address may belong to a compromised machine of a private person. Mitigation: D8 (basis, retention, removal, suppression), honest wording, and the maintainer's decision on publication.
- **Strix unavailable or CORS wrong.** Every visitor sees the unavailable state. Mitigation: the state is explicit and tested; the CORS allowlist is part of the live check.
- **Abuse of the list search.** The `q` parameter is a substring search against Strix. Mitigation: Strix bounds its length and rate; the page sends at most one request per change and debounces typing.
- **Attacker-controlled text on a public page.** Usernames and chat can contain anything. Mitigation: D4, a single rendering path, tests and the ESLint rule.
- **Cache churn from arbitrary addresses.** Mitigation: the shells are small and carry no data (D1, D2).
- **Code and release drift.** The code can sit on `main` before the release. Mitigation: the release pull request is the gate.

## Migration Plan

1. Merge the proposal (`docs(openspec): propose add-threat-landscape-page`, pull request 725).
2. Gate A: the Strix public routes answer (`/v1/stats`, `/v1/bots`, `/v1/bots/{ip}`, `/v1/activity`) and the CORS header for the website origin is present. Record the evidence.
3. Gate B: at least one day of public data, with at least one bot in `/v1/bots`. Record the evidence.
4. Merge the code pull request `feat(threats)` to `main`. The pages are not yet live.
5. Merge the release-please release pull request, after the maintainer's review of the privacy text and the German and English copy. Deploy follows the release.
6. Live check of both locales: the overview, the list, a detail page, the sitemap, the cache rules, the browser states and the noindex headers.

**Rollback:** revert the release (Cloudflare Workers keeps earlier versions), or remove the pages in a follow-up release.

## Open Questions

1. The HTTP status of unknown addresses (D2): 200 with `noindex` and a not-found state, or a server-side 404 (option B).
2. Whether the navigation entry appears under "Mehr" or in the footer (proposal, open questions).
3. The legal review of D8 and the privacy text, by the maintainer.
4. Whether the overview's 30-day range should be hidden until 30 days of data exist (currently shown, with the empty state).
5. Whether `topCommands` shows `other` as a bar (currently yes, with its meaning in the copy).
