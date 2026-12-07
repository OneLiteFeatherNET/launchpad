# Proposal: Threat globe on the threat landscape page

Shipped as `feat(threats)`. Code pull request title: `feat(threats): show bot sources on a globe`.

## Why

The threat landscape page explains the honeypot in words and then lists figures. Visitors who arrive from a link about Minecraft bots cannot see where the traffic comes from. The numbers say that bots reached the server, not where they are. A map answers the first question a visitor has after "what is this", and it answers it without any address being shown.

BLUF: a globe sits at the top of the overview, directly under the three intro sentences. Arcs fly from the approximate location of each bot to the honeypot in Helsinki. The arcs come from two places: the live activity stream (new sessions, live) and a new Strix endpoint that lists the locations of the last 24 hours (fading arcs). No IP address is drawn, named or linked. The globe loads only when it becomes visible, works without WebGL and without motion, and states the same information as text.

**Commit type and scope:** `feat(threats)`. The code pull request is titled `feat(threats): show bot sources on a globe`.

## What Changes

- **Globe section** on the overview at `/<locale>/threat-landscape`, directly after the lead and before the range selector and the totals. Heading, one caption line, the globe, a text summary and the DB-IP credit.
- **Target.** Arcs end at a fixed point, about 60.17 N, 24.94 E (Helsinki), defined as a constant in the page and passed to the globe. It is not read from the API.
- **Live arcs.** Each `bot` event of the activity stream that carries coordinates draws one arc for a short time (about one minute), weighted by the bots of that row. The globe uses the page's existing stream connection; it opens no second one.
- **24-hour arcs.** `GET /v1/map?range=24h` returns `{generatedAt, range, points: [{lat, lon, bots, sessions, lastSeen}]}`. Each point draws one arc whose opacity falls with the age of `lastSeen` over 24 hours. The map is requested after mount and refreshed every five minutes.
- **Data contract.** Bot rows, bot details and activity items gain optional, nullable `lat` and `lon` (numbers, rounded to one decimal by Strix). The parsers accept them as optional keys and keep rejecting unknown keys. A missing or null coordinate means "no arc". The `/v1/map` parser is as strict as every other parser: unknown keys, an address field, or a null coordinate in a point reject the whole document.
- **Rollout order.** This launchpad change must be released before the Strix change `add-bot-coordinates` is deployed. The page rejects unknown fields, which broke the page once already on 2026-12-06. Until Strix sends coordinates, the globe shows the target and an empty state, and the rest of the page works as it does today. A `404` from `/v1/map` is read as "no data yet" (empty state), not as an outage.
- **Library.** d3-geo (ISC) with topojson-client (ISC) on a 2D canvas: an orthographic globe with land outlines from `world-atlas` (public domain). globe.gl was measured first at 569 KB gzip, above the 250 KB gate, and rejected; `design.md` D2 records it. The globe code is a client-only component loaded in its own chunk, imported when the section first becomes visible. It is not in the initial bundle.
- **Accessibility and fallbacks.**
  - `prefers-reduced-motion: reduce`: no auto-rotation and no animation; arcs are drawn statically.
  - No canvas or no JavaScript: a text list of the top source countries from the stats API that the page already loads; the fixed sentences stay in the server-rendered HTML.
  - A text summary for screen readers: the number of source locations in the last 24 hours and the top countries.
  - Colours come from the existing theme tokens in light and dark mode.
  - Works at 360 pixels without horizontal page scroll.
- **Attribution.** The DB-IP (CC BY 4.0) credit is shown next to the globe, reusing the existing credit component.
- **Privacy.** The globe shows rounded coordinates only. No IP address is drawn, stored in an arc, shown in a tooltip or put in the DOM of the globe. Arcs carry no address field.
- **Tests** as listed in `tasks.md`: unit tests for the parsers and the arc-building logic with injected clocks; component tests for the fallback and the summary; the existing architecture, i18n and SEO tests stay green.

Out of scope:

- city or country names on the globe;
- clicking an arc to open a bot (possibly later);
- any change to Strix (the Strix side is the separate change `add-bot-coordinates`);
- a second globe on the bot list or on the groups page;
- a map tile layer or any external texture or script.

## Capabilities

### New Capabilities

- `threat-globe`: the globe section, its live and 24-hour arcs, its fallbacks, its loading and its attribution.
- `threat-coordinates`: the optional coordinate fields of the bot rows, the bot detail and the activity items, and the `/v1/map` document.

### Modified Capabilities

- `threat-landscape-page`: the order of the overview. The requirement "The figures follow the lead directly" gains the globe as the first figure. The delta is in `specs/threat-landscape-page/spec.md`.

## Dependencies

- **Proposal pull request** `docs(openspec): propose add-threat-globe`, merged before the code pull request is opened.
- **Strix change `add-bot-coordinates`** is not deployed before this change is released and verified live (rollout order above). The Strix side adds the `lat` and `lon` fields and the `/v1/map` endpoint; this proposal assumes both are delivered by that one change.
- **Change `clarify-threat-landscape`** (in flight) defines the requirement that this change modifies. If it is not merged first, its requirement text is the baseline of the delta.
- **Change `add-security-headers`** (in flight, report-only CSP): the land data and script are served from the site itself, so the future enforced policy needs no external host for them.

## Impact

- `pages/threat-landscape/index.vue`: the globe section and the target constant.
- `layers/threats/components/`: a globe wrapper (lazy loader), the client-only canvas, and a text summary.
- `layers/threats/composables/`: a map composable (`/v1/map`, five-minute refresh) and the arc state fed from the shared stream.
- `layers/threats/utils/`: the `/v1/map` parser, the arc builder, the fallback and the colour mapping; the optional coordinate keys in `parseBots.ts`; `urls.ts` gets the map URL.
- `layers/threats/types.ts`: coordinates on bot rows, bot details and activity items; the map document type.
- `public/`: optionally the self-hosted land outline (`land-110m.json`), when it is not bundled into the lazy chunk.
- `package.json`, `pnpm-lock.yaml`: the runtime dependencies `d3-geo` and `topojson-client`, and the data package `world-atlas`, justified in `design.md` as `AGENTS.md` requires.
- `i18n/locales/de.json`, `en.json`: new keys.
- `tests/threats/`: new and changed unit and component tests.

No change to caching: the overview HTML stays request-independent, and the map and the stream are read by the browser only.
