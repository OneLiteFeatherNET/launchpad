## Context

`add-threat-landscape-page` ships three views over the Strix API: the overview with a live feed of sessions (`GET /v1/activity`), the bot list with one card per address (`GET /v1/bots`) and the bot detail (`GET /v1/bots/{ip}`). The browser fetches all of it after mount (its decision D1), so cached HTML carries no data.

The maintainer's review found two problems. The feed lists sessions, so one address appears many times. The bot list renders a tall card per bot. The maintainer also wants the threat grouped by network (AS) and by country.

Strix's per-bot documents already carry the fields needed for one row per address: address, AS organisation, country, sessions, furthest stage, first and last seen. Grouping needs counts over all bots, which the browser cannot compute without downloading the whole bot table.

Repository facts (launchpad, checked 2026-12-06):

- `layers/threats` holds `BotFilters.vue`, `botListController.ts`, `urls.ts` (`botsUrl`, `activityUrl`, `botUrl`), `parseBots.ts` and the composables `useBotList.ts` and `useActivityFeed.ts`. The filter state (stage, country, search, sort) and its URL builder are the logic this change reuses.
- `AGENTS.md`: no render reads `route.query`, cookies or request headers; `tests/architecture/request-independent-render.spec.ts` enforces it; bot-supplied text goes through `BotText` only; `v-html` is an error in the threat paths.
- `pnpm quality` compares ESLint and TypeScript error counts with `quality-baseline.json` and fails when a count rises.

## Goals / Non-Goals

**Goals**

- One row per address in the feed, with the same filters as the bot list.
- A table layout for the bot list that works at 360 pixels without horizontal scroll.
- Grouping by AS and by country with counts computed by Strix, and expandable rows that show bots.
- The constraints of `AGENTS.md` hold for every new path, and the tests say so.

**Non-Goals**

- Client-side aggregation over the bot list.
- Charts per group, maps, alerting.
- Server-side rendering of any figure or group.

## Decisions

Each decision follows the MADR 4.0 shape used in `add-threat-landscape-page/design.md`: context, drivers, options, outcome, consequences.

### D1. The feed reads the bot list, one row per address

**Context and problem statement:** the feed currently reads `GET /v1/activity`, which returns sessions. One address with many sessions fills the feed.

**Decision drivers:**

- One row per address, and the feed stays short.
- The feed needs the same filters as the bot list, so one controller serves both.
- The 60-second polling rule and the failure behaviour of `add-threat-landscape-page` stay.

**Considered options:**

- **A. Keep `/v1/activity` and group the entries in the browser** (by address, keeping the newest). Ten entries of the feed may then show three addresses; the feed would have to fetch more entries than it shows, and filters would not apply to the server's own order.
- **B. Read `GET /v1/bots?sort=last_seen&limit=10`.** The API already returns one row per address, sorted by the last session. Filters and search use the same parameters as the list. Chosen.
- **C. Add a Strix endpoint for "addresses active now".** A new contract for a list that B already provides.

**Decision outcome:** B.

**Consequences:**

- The feed's model changes from session entries to bot rows. The feed no longer shows the time of each session, only the last-seen time of the address. The per-session detail stays on the bot detail page.
- `GET /v1/activity` is no longer read by the website. Strix keeps it; removing it is a Strix decision, not part of this change.
- A visitor who filters the feed by stage sees addresses whose furthest stage matches, which is the list's meaning, not a feed of sessions.

### D2. The bot list is a table; the narrow layout is a two-line row

**Context and problem statement:** the card per bot takes a screen height per address. The maintainer wants a compact list that can be compared.

**Decision drivers:**

- Columns for the facts a visitor compares: address, country, AS, sessions, furthest stage, last seen.
- Sorting by the three columns Strix already supports (`last_seen`, `first_seen`, `sessions`), with `aria-sort`.
- A phone at 360 pixels has no room for six columns; there must be no horizontal page scroll.

**Considered options:**

- **A. A `<table>` that scrolls horizontally inside its own container on narrow screens.** Keeps the markup simple; the page does not scroll, but the table does, and the columns are hard to scan.
- **B. A `<table>` on wide screens and a list of two-line rows on narrow screens, both built from one row component.** The narrow row shows the address and the last seen on the first line, the country, AS, sessions and stage on the second. Chosen.
- **C. A card per bot with the facts in a grid.** The shape the maintainer rejected.

**Decision outcome:** B. On wide screens the rows are a semantic `<table>` with `<th scope="col">` headers. On narrow screens the same data is rendered as a list (`<ul>`) of two-line items, so each row is one `<li>`. Both are generated from the same row model, so the sort headers and the data stay in one place.

**Consequences:**

- Sort headers are buttons inside `<th>` with `aria-sort` on the `<th>` of the active column.
- The narrow list gets its own test at 360 pixels (browser check in the code pull request), and the wide table gets a component test.
- The table shows the same usernames and brand as before only in the detail page; usernames are not a column, so the table carries no bot text beyond the address. Search still matches usernames.

### D3. Grouping is computed by Strix, not in the browser

**Context and problem statement:** the groups page counts bots per AS and per country. The browser holds at most one page of bots at a time.

**Decision drivers:**

- Counts must cover all bots, not the loaded page.
- The browser must not download the whole bot table (its size grows with the number of addresses).
- Repeatability: the same request gives the same counts within a refresh window.

**Considered options:**

- **A. Aggregate in the browser by paging through `GET /v1/bots`.** Downloads everything; slow and expensive on mobile; the page would wait for every page.
- **B. A Strix endpoint `GET /v1/groups?by=asn|country&sort=bots|sessions|last_seen&limit=50`** that aggregates in the database (`add-bot-groups`). Chosen.
- **C. Precompute groups in a nightly job.** Stale by up to a day, and a second store to maintain.

**Decision outcome:** B. The response is `{ generatedAt, by, items: [ { key, asn|null, asOrg|null, country|null, bots, sessions, firstSeen, lastSeen, maxStage } ] }`. `key` is the AS number as text or the country code, and `"unknown"` for bots without ASN or country.

**Consequences:**

- The website depends on `add-bot-groups` being released and routed (Kubernetes-FLUX Ingress prefix `/v1/groups`). Until then the groups page shows its unavailable state; the feed and the table ship without it.
- The groups page is a single request per toggle state and sort; it has a `limit` of 50 and no cursor. Groups beyond 50 are not shown; the page states the limit.

### D4. Expanding a group loads its bots from the bot endpoint

**Context and problem statement:** a group row should show its bots without leaving the page, and the bot list should open filtered to the group.

**Considered options:**

- **A. Expanded row fetches `GET /v1/bots?asn=<n>` (or `country=<cc>`, `limit=20`) on the first expansion.** Reuses the bot endpoint and its response guard. Chosen.
- **B. Strix returns the top bots inside each group.** Makes the group response larger for every row, and repeats the bot document in a second shape.
- **C. Link only, no expansion.** Loses the purpose the maintainer asked for: seeing the bots of a group at a glance.

**Decision outcome:** A. Expansion is a disclosure button (`aria-expanded`, `aria-controls`), operable with Enter and Space, and the first expansion fetches; later expansions reuse the loaded rows until the page is reloaded. The expanded area shows up to 20 bots and a link "alle anzeigen" / "show all" to `/<locale>/threat-landscape/bots?asn=<n>` or `?country=<cc>`.

**Consequences:**

- The group key is validated before a request: an AS key must be digits only, a country key two letters, and `unknown` sends no request (the bot list cannot filter on "unknown" and the expansion says so, linking to the list without a filter).
- The pre-filtered bot list reads its filter from the URL (see D5).

### D5. Filter state from the URL is applied on the client after mount

**Context and problem statement:** the "show all" link must open the bot list filtered to one AS. The bot list is cached at the edge, so no render may depend on the query string (`request-independent-render.spec.ts`).

**Decision drivers:**

- The cached HTML is the same for every query string.
- The filter must work on a direct visit and after client-side navigation.
- The architecture test must keep catching a `route.query` read in a render.

**Considered options:**

- **A. Read `route.query` in the render.** Forbidden: the HTML would vary per query string and the edge would serve one visitor's filter to others.
- **B. Read `route.query` once, in `onMounted`, and set the filter state.** The first render is the default state; the filter applies after mount, and the request for the filtered list is made from the client. Chosen.
- **C. Put the filter in a cookie or in the session storage.** Cookies are forbidden in cached renders, and storage is per visitor and cannot be shared by a link.

**Decision outcome:** B. The bot list and the groups page read `asn` and `country` only inside `onMounted`. The architecture test is extended: it allows a `route.query` read inside an `onMounted` callback in the threat pages and composables, and forbids it everywhere else. The rule is written in `AGENTS.md`'s caching section.

**Consequences:**

- A visitor who opens `/en/threat-landscape/bots?asn=64500` sees the unfiltered list for a moment, then the filtered one. The loading state covers the change.
- The filter from the URL is applied only when it is valid (digits for `asn`, two letters for `country`); an invalid value is ignored and no request carries it.
- Removing the filter is a visible control ("all networks"), and the URL is not rewritten, so the back button returns to the group.

### D6. Shared controls for the feed and the list

**Context and problem statement:** the feed needs search, stage and country filters; the bot list has them too. Two implementations would diverge.

**Decision outcome:** the feed and the bot list use `BotFilters.vue` and `botListController.ts` unchanged in logic. The feed passes a fixed sort (`last_seen`) and limit (10) and hides the pagination control. The filter state of the overview is component state, not the URL (D5 covers the list only, because the overview is a landing page and is not linked with filters).

**Consequences:** the feed has the same validation and URL builder as the list (`botsUrl`), so the request shape is tested once.

### D7. Indexing and the sitemap

The groups page is indexable like the overview and the list. It is listed in `server/api/__sitemap__/index-pages.ts` (or the static entries, as `add-threat-landscape-page` task 6.3) for both locales with alternates, and it carries a meta description in the page language. Expanded bot rows are not in the HTML before a click, and the page's HTML carries no groups, so search engines index the method text and the page structure only. This is the same position as for the list.

### D8. Privacy

Groups publish AS organisations and countries derived from the source addresses already published on the bot list. The legal basis and retention of `add-threat-landscape-page` apply unchanged. A group of one bot is shown; hiding it would not hide the address, which the bot list shows.

## Risks / Trade-offs

- **Strix lag.** If `add-bot-groups` is not routed, the groups page shows its unavailable state and the rest of the site works. The release waits for the route (Dependencies).
- **Wrong totals on a busy group.** Counts come from Strix's aggregation at one time (`generatedAt`); the page shows the time so a visitor sees the age.
- **Architecture test loosening (D5).** Allowing `route.query` inside `onMounted` is a deliberate exception. The test must still fail for a `route.query` read in the template, in `setup` and in computed values; the test is written first (task 1.x).
- **Table on phones.** Two layouts from one model can diverge; a shared row model and a 360-pixel browser check keep them aligned.
- **Pre-filtered links for unknown networks.** `unknown` cannot be filtered in the API; the expansion links to the unfiltered list and says so, rather than inventing a filter.

## Migration Plan

1. `add-threat-landscape-page` is merged and released (its gates A and B hold).
2. `add-bot-groups` is merged, released and routed (`/v1/groups`, `asn` filter). Its verification: `curl -sS "https://api-lanius.onelitefeather.net/v1/groups?by=asn&sort=bots&limit=5"` returns `items`; `curl -sS "https://api-lanius.onelitefeather.net/v1/bots?asn=<n>&limit=1"` answers with the same `asn`.
3. This change's code pull request lands: feed and table first (no dependency), then the groups page behind the endpoint. The release is one `feat(threats)` release.
4. The live check (feed rows unique per address, table at 360 pixels, groups page with both toggle states, expansion by keyboard, "show all" pre-filtered) is recorded in the release pull request.

Rollback: revert the code pull request; the threat landscape pages return to the state of `add-threat-landscape-page`. No data is written by the website, so no data is rolled back.

## Open Questions

- **Expansion size:** 20 bots inline (D4). The maintainer confirms.
- **Default group sort:** bot count, then sessions (`bots`). The maintainer confirms.
- **Unknown label:** "unbekannt" / "unknown". The maintainer confirms.
- **Feed content:** the feed loses the per-session time (D1). The maintainer confirms that last seen per address is what the feed should show.
