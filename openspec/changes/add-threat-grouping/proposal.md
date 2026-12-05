# Proposal: Group the threat landscape by address, network and country

Shipped as `feat(threats)`. Code pull request title: `feat(threats): group the threat landscape by address, network and country`.

## Why

The threat landscape pages (`add-threat-landscape-page`) show the honeypot's data one session at a time. The maintainer tried them and reported two problems:

- **The overview's live feed repeats the same address.** The feed lists sessions, so one scanning address that connects ten times fills ten rows. The feed is meant to show who is knocking now; it shows one address many times and pushes the rest of the overview far down the page.
- **The bot list is a long scroll of tall cards.** Each bot has its own card with the usernames, the brand and the stage. A list of a few hundred addresses is unreadable on a phone and hard to compare.

The maintainer also wants to see the threat as networks and countries: many scanners come from the same hosting provider, and a single provider or country is a more useful unit than one address. Nothing on the site answers "which networks send the most bots".

BLUF: this change makes the feed one row per address, turns the bot list into a compact table with sortable columns and a two-line layout on narrow screens, and adds a new page `/<locale>/threat-landscape/groups` that groups the bots by autonomous system (AS) or by country and lets a visitor expand a group to see its bots. Search and filters are the same on every page, built on the existing bot filter logic.

The grouping is computed by the Strix API (`GET /v1/groups`, change `add-bot-groups` in the Strix repository), not in the browser. The browser would otherwise have to download every bot to count them.

## What Changes

- **Overview live feed becomes one row per address.** The feed reads `GET /v1/bots?sort=last_seen&limit=10` instead of `GET /v1/activity`. Each row shows the address (a link to the bot page), the country, the AS organisation, the number of sessions, the furthest stage reached and the last-seen time relative to now. Above the feed sit a search field (address or username, `q`), a stage filter and a country filter; they use the same controls and the same API parameters as the bot list. Polling stays at 60 seconds while visible. Below the feed is a button to the full bot list. Empty and error states match the bot list.
- **Bot list becomes a compact table.** Columns: IP, country, AS organisation, sessions, furthest stage, last seen. The columns for last seen, first seen and sessions are sortable by clicking the header; the header carries `aria-sort`. On screens 360 pixels wide each bot is one compact two-line row, and no horizontal page scroll occurs. Existing filters, search and cursor pagination stay. A new optional filter for the AS number (`asn`) is set when a visitor arrives from a group.
- **New groups page** at `/<locale>/threat-landscape/groups`, titled "Netze und Länder" (de) and "Networks and countries" (en). A toggle switches between AS and country. The table lists groups from `GET /v1/groups?by=asn|country&sort=bots|sessions|last_seen&limit=50` with the bot count, the session count, first and last seen and the furthest stage. A row expands (a disclosure button with `aria-expanded`, operable by keyboard) to show up to 20 bots of that group from `GET /v1/bots?asn=<n>` or `GET /v1/bots?country=<cc>`, and a link "alle anzeigen" / "show all" opens the bot list pre-filtered. The page is indexable, is listed in the sitemap for both locales with alternates, and is linked from the overview and the bot list.
- **Unknown group.** Bots without an AS number (or without a country) form the group with key `unknown`, shown with its own label.
- **Constraints carried over from `AGENTS.md`** (stated as requirements in the spec delta):
  - data is fetched in the browser after mount; cached HTML carries no figures, addresses, networks or bot text;
  - no render reads `route.query`; a filter passed in the URL is applied on the client after mount only, and only where needed;
  - bot-supplied text is rendered only through `BotText`; AS organisation names are DB-IP data and are rendered as plain interpolated text;
  - i18n in German and English; MD3 tokens only; `pnpm quality` must not rise.

- **Filter query and facets.** One query field on the bot list and above the overview feed parses Shodan-style `key:value` tokens plus free text, for example `country:NL asn:33915 stage:payload version:1.8 protocol:47 brand:fabric user:Notch server:play.example.net 83.82.`. Tokens map to the Strix parameters `country`, `asn`, `stage`, `protocol`, `brand`, `username` and `server`; `version:` resolves through the version table below to a protocol number; free text becomes `q`. Quoted values are allowed (`server:"a b"`). Parsed tokens render as removable chips. An invalid or ambiguous token shows an inline error and is not sent. Facets beside or above the list show the top countries, networks and protocol versions (`GET /v1/groups?by=country|asn|protocol`, limit 5 to 10); clicking a value in a row or a facet adds its token. The filter state lives in the browser after mount. If the query is mirrored into the URL for sharing, it is read on the client after mount only (see D5).
- **Minecraft release names.** Wherever a protocol version is shown (the top list on the overview, the session details on the bot page, the version facet), the release name is shown next to the number from a static table in `layers/threats`, for example `47` as `1.8-1.8.9`. The table is maintained by hand from the protocol version list on minecraft.wiki and is checked there during implementation. `-1` shows as "unbekannt / Status-Ping ohne Version" (de) or "unknown / status ping without version" (en); a number that is not in the table shows as "Protokoll N" (de) or "protocol N" (en).
- **FAQ on the overview.** The explanation section of the overview (the method and the limits) becomes a list of question and answer pairs in German and English, each answer in a native `<details>`/`<summary>` disclosure. The questions cover: what a honeypot is, what a row means, why an address is listed and whether that is an accusation, whether passwords are stored, where country and AS data come from (DB-IP, CC BY 4.0), how long data is kept (365 days), how an address is removed (contact address), and what the stages `ping`, `login`, `chat_or_command` and `payload` and the Minecraft version mean. The FAQ is static copy and carries a schema.org `FAQPage` JSON-LD block. The JSON-LD contains no bot data.
- **Live updates.** The overview feed and the bot list subscribe to the Strix Server-Sent Events stream `GET /v1/activity/stream` (events `bot`, each carrying one bot-list item) and merge incoming rows on the client, respecting the active filters. Without a working stream (stream failure, or no `EventSource` support) they fall back to the polling described above. The stream pauses while the tab is hidden. A visible "Live" indicator states whether the stream is connected.

## Capabilities

### Modified Capabilities

- `threat-landscape-page` (as defined by `add-threat-landscape-page`): the live feed, the bot list and the sitemap requirement change. The delta is in `specs/threat-landscape-page/spec.md`.

### New Capabilities

- `threat-groups`: the groups page, its toggle, its expansion, its links and its indexing. The delta is in `specs/threat-groups/spec.md`.
- `threat-faq`: the overview's question and answer section, its disclosures and its FAQPage data. Delta in `specs/threat-faq/spec.md`.
- `threat-search`: the query field, its tokens and chips, the facets, the release names of protocol numbers and the version table. Delta in `specs/threat-search/spec.md`.
- `threat-live`: the live stream, the merge of incoming rows, the live indicator and the polling fallback. Delta in `specs/threat-live/spec.md`.

## Impact

- **Code:** `layers/threats` gains the group document type and guard (`parseGroups`), URL builders for `/v1/groups` and for the `asn` filter, a composable for groups and one for the expansion of a group, and components for the table, the toggle and the expandable row. The feed composable switches its URL. `pages/threat-landscape/groups/index.vue` is the new page; `pages/threat-landscape/index.vue` and `pages/threat-landscape/bots/index.vue` change to the new layout. The sitemap static entries gain the groups page.
- **Content:** German and English copy for the groups page, the column headers, the toggle and the "show all" link.
- **Tests:** F.I.R.S.T. unit tests for the guards, the URL builders, the sort-state mapping and the feed's row mapping; component tests for the table and the expansion; architecture tests extended for the new page.
- **No new runtime dependency.**

## Dependencies

- **Strix change `add-bot-groups`** must be released and routed before the groups page ships. It provides `GET /v1/groups` with `by=asn|country|protocol` (each item carries `protocolVersion` when `by=protocol`), and the filters `asn`, `country`, `stage`, `protocol`, `brand`, `username`, `server` and `q` on `GET /v1/bots`. The Kubernetes-FLUX tunnel Ingress must route the prefix `/v1/groups` to Strix, next to `/v1/bots` and `/v1/activity`.
- **Strix change `add-activity-stream`** provides `GET /v1/activity/stream` as Server-Sent Events with `bot` events that carry one bot-list item. It must be released and routed (the Ingress must not buffer `text/event-stream`, and the CORS allowlist must cover the stream). Without it the live updates fall back to polling; nothing else waits for it.
- Parts 1 and 2 of this change (feed and table) do not depend on the groups endpoint. They depend on `add-bot-groups` only for the `asn` filter, which the expansion uses and the table's optional filter reads. The filter query and facets depend on the extra filters of `add-bot-groups`; the facets additionally on `by=protocol`.
- **`add-threat-landscape-page`** must be merged first: this change modifies its requirements and reuses its layer, components and tests. The code pull request of this change is opened after that code pull request is merged. Until `add-threat-landscape-page` is archived, `openspec validate` reports that the target spec does not exist yet; the MODIFIED blocks apply once it is archived, and this change is archived after it.
- **DB-IP** attribution (CC BY 4.0) on the new page, as on the existing pages.

## Privacy and legal basis

No new data is collected. The groups page publishes AS organisations and countries, derived from the source addresses the existing page already publishes, under the same legal basis and retention as the bot list (see `add-threat-landscape-page`, privacy section). A group with one bot is not hidden: a single address already appears on the bot list. The privacy notice gets no new section; a maintainer checks that the existing honeypot section still describes the pages.

## Out of scope

- Maps, charts over time per group, and alerting.
- Any verdict that a network or country is malicious. A listed network is the source of scans, not a judgement about the organisation behind it, as the existing pages state.
- Changes to the Strix data model beyond what `add-bot-groups` specifies.
- Renaming the bot list or changing its URL.
- Full-text search syntax beyond `key:value` tokens and free text (no boolean operators, no ranges).
- Automatic version detection beyond the static table: a number missing from the table is shown as "Protokoll N", not guessed.
- Paging beyond 50 groups and beyond 20 bots per expanded group; the "show all" link leads to the paged bot list.

## Open questions

- **FAQ wording:** the German and English answers are drafted with the change and reviewed by the maintainer, including the answer on accusation and the removal path.
- **Version table:** the initial table is the one listed above; the maintainer confirms the entries against minecraft.wiki before the code pull request.
- **Live indicator:** whether the "Live" indicator shows when the stream is connected only, or also during polling fallback.


- **Expansion limit:** 20 bots per group are shown inline. Is that enough, or should the expansion page through the bot list directly? The maintainer decides; the spec uses 20.
- **Unknown group label:** "unbekannt" / "unknown" is the working label. The maintainer confirms the wording.
- **Default group sort:** the proposal sorts groups by bot count, then by sessions. The maintainer confirms the default.
- **Navigation:** the groups page is linked from the overview and the bot list only. A header entry depends on the navigation decision of `add-threat-landscape-page` (its open question 1).
