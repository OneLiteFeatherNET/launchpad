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

## Capabilities

### Modified Capabilities

- `threat-landscape-page` (as defined by `add-threat-landscape-page`): the live feed, the bot list and the sitemap requirement change. The delta is in `specs/threat-landscape-page/spec.md`.

### New Capabilities

- `threat-groups`: the groups page, its toggle, its expansion, its links and its indexing. The delta is in `specs/threat-groups/spec.md`.

## Impact

- **Code:** `layers/threats` gains the group document type and guard (`parseGroups`), URL builders for `/v1/groups` and for the `asn` filter, a composable for groups and one for the expansion of a group, and components for the table, the toggle and the expandable row. The feed composable switches its URL. `pages/threat-landscape/groups/index.vue` is the new page; `pages/threat-landscape/index.vue` and `pages/threat-landscape/bots/index.vue` change to the new layout. The sitemap static entries gain the groups page.
- **Content:** German and English copy for the groups page, the column headers, the toggle and the "show all" link.
- **Tests:** F.I.R.S.T. unit tests for the guards, the URL builders, the sort-state mapping and the feed's row mapping; component tests for the table and the expansion; architecture tests extended for the new page.
- **No new runtime dependency.**

## Dependencies

- **Strix change `add-bot-groups`** must be released and routed before this change ships. It provides `GET /v1/groups` and the `asn` filter on `GET /v1/bots`. The Kubernetes-FLUX tunnel Ingress must route the prefix `/v1/groups` to Strix, next to `/v1/bots` and `/v1/activity`.
- Parts 1 and 2 of this change (feed and table) do not depend on the groups endpoint. They depend on `add-bot-groups` only for the `asn` filter, which the expansion uses and the table's optional filter reads.
- **`add-threat-landscape-page`** must be merged first: this change modifies its requirements and reuses its layer, components and tests. The code pull request of this change is opened after that code pull request is merged. Until `add-threat-landscape-page` is archived, `openspec validate` reports that the target spec does not exist yet; the MODIFIED blocks apply once it is archived, and this change is archived after it.
- **DB-IP** attribution (CC BY 4.0) on the new page, as on the existing pages.

## Privacy and legal basis

No new data is collected. The groups page publishes AS organisations and countries, derived from the source addresses the existing page already publishes, under the same legal basis and retention as the bot list (see `add-threat-landscape-page`, privacy section). A group with one bot is not hidden: a single address already appears on the bot list. The privacy notice gets no new section; a maintainer checks that the existing honeypot section still describes the pages.

## Out of scope

- Maps, charts over time per group, and alerting.
- Any verdict that a network or country is malicious. A listed network is the source of scans, not a judgement about the organisation behind it, as the existing pages state.
- Changes to the Strix data model beyond what `add-bot-groups` specifies.
- Renaming the bot list or changing its URL.
- Paging beyond 50 groups and beyond 20 bots per expanded group; the "show all" link leads to the paged bot list.

## Open questions

- **Expansion limit:** 20 bots per group are shown inline. Is that enough, or should the expansion page through the bot list directly? The maintainer decides; the spec uses 20.
- **Unknown group label:** "unbekannt" / "unknown" is the working label. The maintainer confirms the wording.
- **Default group sort:** the proposal sorts groups by bot count, then by sessions. The maintainer confirms the default.
- **Navigation:** the groups page is linked from the overview and the bot list only. A header entry depends on the navigation decision of `add-threat-landscape-page` (its open question 1).
