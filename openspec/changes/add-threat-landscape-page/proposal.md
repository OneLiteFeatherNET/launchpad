# Proposal: Threat landscape page

Shipped as `feat(threats)`.

## Why

Visitors of onelitefeather.net hear that the network is attacked, but they cannot see what those attacks look like. Operators and players ask whether a Minecraft server with a public address is really hit by bots, and what those bots do. The website has no answer that is measured and public.

BLUF: this change adds a bilingual public section, "Threat landscape" (en) and "Bedrohungslage" (de), built from what the OneLiteFeather honeypot records. It has three views:

- an **overview** with totals, rankings, a time series and a live activity feed;
- a **bot list** of the source addresses that reached the honeypot, with filters, sorting and pagination;
- a **bot detail page** per source address that shows what the bot did, how it did it, and when it was last online, in the way Shodan shows a host.

The data comes from the Strix API (`add-stats-api` and the per-bot endpoints of the same repository). The page explains what a honeypot is and that the figures describe what one server address sees, not the whole internet.

On 2026-12-05 the maintainer decided to publish the per-bot view. This replaces the earlier rule of aggregates only. The page ships as soon as the API is live and holds at least one day of data.

**Commit type and scope:** `feat(threats)`. The code pull request is titled `feat(threats): add the threat landscape page`.

## What Changes

- **Overview** at `/<locale>/threat-landscape` (same slug in German and English). Titled "Bedrohungslage" (de) and "Threat landscape" (en). It shows:
  - a range selector with 24 hours, 7 days and 30 days, 7 days by default, applied to the totals, the time series and the rankings;
  - the totals: handshakes, status pings, login attempts, commands, chat messages, payloads and unique sources;
  - a time series of status pings and login attempts;
  - rankings of countries, client brands, commands, protocol versions and payload kinds, at most ten entries each, with the catch-all labelled "other";
  - a **live activity feed** with the newest sessions across all bots, refreshed every 60 seconds while the page is visible; each entry links to its bot;
  - the explanation, the method and its limits, the DB-IP credit and a freshness line.
- **Bot list** at `/<locale>/threat-landscape/bots`. One row per source address: address, AS organisation, country, first seen, last seen, sessions, furthest stage reached, last client brand and up to five usernames. Filters for stage, country and a search over address and username. Sorting by last seen (default), first seen or sessions. "Load more" with the cursor the API returns, 50 rows per page.
- **Bot detail page** at `/<locale>/threat-landscape/bots/<ip>`. Shows the address; last seen as a relative and an absolute time; first seen; AS organisation and country; the number of sessions; the furthest stage; the last client brand; the usernames; and the most recent 20 sessions, newest first, each with its event timeline (time, event, command, text, payload kind). An address the API does not know shows a not-found state with a link back to the list.
- **Bot-supplied text** (usernames, client brands, chat text, commands, server addresses, payload text) is rendered as escaped plain text. It is never HTML, never a link, and long values wrap.
- **Privacy notice:** the German notice in `pages/privacy.vue` (served at `/de/privacy` and `/en/privacy`) gets a section on the honeypot: purpose, legal basis, data categories, retention, the right to object and the removal contact. Its "Stand" date is updated.
- **Honest states:** loading, ready, empty, unavailable with retry, partial (a tile without a value) and not-found. No zero is ever shown as a measurement.
- **Indexing:** the overview and the bot list are indexable and listed in the sitemap in both languages with their alternates. Bot detail pages are `noindex` and are not in the sitemap.
- **Caching:** the HTML of the three pages follows the edge rule for `/en/**` and `/de/**`. The figures, the feed and the bot data are requested by the browser, so cached HTML carries no statistics, no addresses and no bot text.

## Capabilities

### New Capabilities

- `threat-landscape-page`: overview, bot list, bot detail, live feed, rendering of bot-supplied text, states, indexing, caching and the honeypot section of the privacy notice.

### Modified Capabilities

- None. A navigation entry is an open question (see below).

## Impact

- **Code:** a new domain layer `layers/threats` (types, runtime guards, pure utilities, composables, components), three pages under `pages/threat-landscape/`, the honeypot section in `pages/privacy.vue`, a public runtime setting for the API base, a route rule and a sitemap exclusion for bot detail pages, an ESLint rule for `v-html` in the new code, and tests. No new runtime dependency: charts stay inline SVG and relative times use `Intl.RelativeTimeFormat`.
- **Content:** UI copy and explanation texts in German and English in the i18n files.
- **Sitemap:** overview and bot list in both languages with alternates; bot detail pages excluded.
- **Caching:** the `/en/**` and `/de/**` rules of `edge-caching-and-seo`. Bot detail pages additionally carry `robots: noindex, follow`.
- **AGENTS.md:** the layer list gains `threats`, and the caching section states that the honeypot data is fetched in the browser.

## Dependencies

- **Strix (`add-stats-api` and the per-bot change):** `GET /v1/stats`, `GET /v1/bots`, `GET /v1/bots/{ip}` and `GET /v1/activity` must be live, with a durable store behind the per-bot endpoints and CORS for the website origin. The name of the Strix change that adds the store and the per-bot endpoints is recorded when it is opened.
- **Lanius:** every event carries a session identifier and a `disconnect` event carries the session duration (addendum of 2026-12-05 to the honeypot contract).
- **Kubernetes-FLUX `add-minecraft-honeypot`:** the public route `api-lanius.onelitefeather.net`, the PostgreSQL cluster in feather-core, and `STRIX_ALLOWED_ORIGINS` containing `https://onelitefeather.net`.
- **Data:** at least one day of public data, so the first view is not empty. The former 14-day gate is removed.
- **Edge caching:** `edge-caching-and-seo` defines the cache rule the pages rely on.
- **Attribution:** DB-IP Lite (CC BY 4.0) supplies country and AS data.

## Privacy and legal basis

- **Purpose and basis:** source IP addresses and the data derived from a connection are processed for IT security research under Art. 6(1)(f) GDPR (legitimate interest). The balancing is summarised in `design.md`, decision D8.
- **Data:** source address, AS organisation, country, connection and session times, commands, text excerpts of at most 256 characters, usernames and client brands as the client sent them, and the server address the client typed. Passwords are never recorded; for login commands only the command name is stored.
- **Publication:** the bot pages publish source addresses. The maintainer decided this on 2026-12-05.
- **Retention:** events and sessions for 365 days, then deleted by a daily job. Bot records are kept while they have sessions.
- **Removal:** a person can ask for removal at the contact address of the imprint. Removal deletes the address's data and keeps the address out of future ingestion, so that the seven-day window of the log store does not bring it back.
- **Objection:** the notice states the right to object under Art. 21 GDPR.

## Out of scope

- Push updates or WebSockets. The feed polls every 60 seconds and nothing more.
- Alerting, operator dashboards and downloads of raw telemetry.
- Threat intelligence about named actors, and any judgement that an address, a country or a client brand is malicious. A listed address is the source of a scan, not a verdict.
- Maps, reverse DNS lookups or other enrichment performed in the browser.
- Translation of bot-supplied text. It is shown as recorded.
- Navigation changes (see Open questions).

## Open questions

- **Navigation:** should the overview appear in the header under "Mehr" or in the footer? Without an entry it is reachable only by URL and the sitemap. The navigation spec would need a MODIFIED requirement; the maintainer decides.
- **Public name:** "Bedrohungslage" and "Threat landscape" are the working titles. The maintainer confirms them.
- **Launch timing:** the page ships once the API holds one day of data. Who confirms that the data is sufficient?
- **Legal review:** the balancing note and the privacy text (`design.md`, D8) are reviewed by the maintainer before the release pull request is merged.
- **HTTP status of unknown addresses:** the shell of `/bots/<ip>` is served with status 200 and `noindex`; the not-found state is shown in the page. A real 404 status needs a server-side lookup (`design.md`, D2). The maintainer confirms the trade-off.
- **Language of the launchpad specs:** the existing specs in `openspec/specs/` are written in German. This change is written in English, as the maintainer asked for this proposal. The maintainer decides which language the repository's specs use from now on.
