# Proposal: Threat landscape page

Shipped as `feat(threats)`.

## Why

Visitors of onelitefeather.net hear that the network is attacked, but they cannot see what the attacks look like. Operators and players ask whether a Minecraft server with a public address is really hit by bots, and what those bots do. The website has no answer that is measured, public and safe to publish.

BLUF: this change adds a bilingual public page, "Threat landscape" (en) and "Bedrohungslage" (de), that shows what the OneLiteFeather honeypot measured: how many handshakes, status pings and login attempts arrived, which countries and client brands they came from, which commands and payload types they sent, and how this developed over time. The numbers come from the statistics API (`add-stats-api` in the Strix repository). The page explains what a honeypot is and that the figures describe what one server address sees, not the whole internet. It ships only once the API is live and about one to two weeks of data exist.

**Commit type and scope:** `feat(threats)`. The code pull request is titled `feat(threats): add the threat landscape page`.

## What Changes

- **New page** `/<locale>/threat-landscape` in German and English. The page is titled "Bedrohungslage" (de) and "Threat landscape" (en).
- **Time range:** the page shows 24 hours, 7 days or 30 days, with 7 days as the default.
- **Totals:** handshakes, status pings, login attempts, commands, chat messages, payloads and unique sources. For 30 days unique sources is replaced by an explanation, because the statistics do not provide it for that range.
- **Time series:** status pings and login attempts over the chosen range.
- **Top lists:** countries, client brands, commands, protocol versions and payload kinds, each with at most ten entries.
- **Explanation block:** what a honeypot is, what it records, that it records no passwords and no chat contents beyond short excerpts, and that the figures describe one address only.
- **Credit:** country data is credited to DB-IP, as its licence requires.
- **Honest states:** a plain message when the statistics are unavailable, and a timestamp that shows how old the figures are.
- **Search and caching:** the page is indexable, listed in the sitemap, and cached at the edge under the same rule as other content pages, so the figures are at most about one hour old on the site.

## Capabilities

### New Capabilities

- `threat-landscape-page`: content, figures, states, explanation, credit, search and caching of the page.

### Modified Capabilities

- None. The page is not linked from the navigation in this change (see Open questions).

## Impact

- **Code:** one new page, one data client for the statistics API, and tests for the states and the no-personal-data rule. No new dependency beyond a chart component if the existing design system lacks one.
- **Content:** explanation texts in German and English under the content collection, following the pattern of other content pages.
- **Sitemap:** the page is added in both languages with the same alternates as other pages.
- **Caching:** covered by the edge-caching rule for `/en/**` and `/de/**` of the change `edge-caching-and-seo`, which must be in place or the page follows the same defaults as other content pages.
- **Privacy notice (Datenschutz):** the notice must describe the honeypot's processing of source addresses before the page ships. The page itself shows no addresses.

## Dependencies

- **Strix (`add-stats-api`):** the statistics endpoint must be live. Before that, the page has no data.
- **Kubernetes-FLUX (`add-minecraft-honeypot`):** deploys the honeypot and the public route.
- **Data:** one to two weeks of honeypot data should exist before the page ships, so the first view is not mostly zeros.
- **Edge caching:** `edge-caching-and-seo` defines the cache rule the page relies on.

## Out of scope

- Live or per-minute figures. The page is a summary, updated at most about hourly.
- Any individual address, username, chat text or per-visitor detail.
- Explanations of individual attacks or threat intelligence about named actors.
- Navigation changes (see Open questions).
- Translations of the statistics' keys beyond the labels the page itself provides.

## Open questions

- **Navigation:** should the page appear in the header under "Mehr" or in the footer? Without an entry it is reachable only by URL and the sitemap. The navigation spec would need a MODIFIED requirement; the maintainer decides.
- **Public name:** "Bedrohungslage" and "Threat landscape" are the working titles. The maintainer confirms them.
- **Launch timing:** the page ships only after the data window. Who decides that the window is sufficient?
- **Language of the launchpad specs:** the existing specs in `openspec/specs/` are written in German. This change is written in English, as the maintainer asked for this proposal. The maintainer should decide which language the repository's specs use from now on.
