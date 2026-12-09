# Proposal: Show the simulated server on the threat landscape page

Shipped as `feat(threats)`. Code pull request title: `feat(threats): show the simulated server`.

## Why

The honeypot does not look empty to a bot. When the simulation is on, Lanius (the Minestom honeypot) runs a busy-looking Paper server with generated players, so a scanner that logs in or pings sees a server that behaves like a real one. The threat landscape page shows what bots did, but a visitor cannot see the other side of that exchange: how many generated players the honeypot shows at any moment, how that number moved over the selected range, and how often bots actually reacted to the fake players (mentions, private messages, plugin and version queries, operator command attempts).

The maintainer asked for these figures on the page. The page is the only place where a visitor learns what the honeypot pretends to be, so the section also has to say plainly that the players are generated and are not people.

BLUF: when the stats API reports a `simulation` object, the overview shows a "Simulated server" section between the totals and the time series: the players now, the peak in the range, a curve over the range (with a gap at each step without a sample) and the six interaction counts in plain language. The current count is labelled with its age relative to the document's `generatedAt` ("as of 4 min ago"), never as live, because it can be up to about ten minutes old. When the API reports no simulation (the honeypot is off), the section is not rendered at all. No generated name is ever shown.

## What Changes

- **Stats contract.** The stats parser accepts an optional top-level `simulation` key. Its value is either `null` or an object with `playersNow` (integer or `null`), `playersPeak` (integer), `points` (at most 1000 entries of `{ t, players }`, where `players` is an integer or `null` for a step without a sample) and `interactions` (exactly six entries, in the order `mention`, `whisper`, `reply`, `plugins`, `version`, `op_command`, each with an integer `count`). A missing key is read as `null`. Every other shape is rejected like the rest of the document: the whole stats document is refused, nothing is half-rendered. Unknown top-level keys are still rejected.
- **Overview section.** `pages/threat-landscape/index.vue` renders a new section `ThreatSimulation` between the totals tiles and the time series, only when `figures.simulation` is an object. It contains two tiles through the existing `ThreatStatTiles` ("Simulated players now", "Peak in range"), the curve over `points` drawn with the existing `seriesPath` helper, and the six interaction counts as a text list. A `null` `playersNow` shows the existing "not available" text, never `0`.
- **Caption and FAQ.** The section has one caption sentence: the players are generated and are not real people. One new FAQ entry (the thirteenth) explains the simulated server in more detail. The FAQ stays free of `FAQPage` markup.
- **Copy.** The section title, tile labels, interaction labels and the caption are added to `i18n/locales/de.json` and `en.json`. The German strings are reviewed by a maintainer before release.
- **Tests** as listed in `tasks.md`: schema, labels, section rendering, null handling, order on the page, FAQ count and key presence.

Out of scope: any change to Strix or Lanius (they ship as `feat(api)` and `feat(honeypot)`); per-pod numbers or a per-pod breakdown; showing fake player names, addresses or session ids; a new time range; changing the bot list, the feed or the globe.

## Dependencies and deploy order

- **launchpad ships first.** Launchpad rejects unknown fields, so the release that knows `simulation` must be live before Strix `expose-simulation-stats` sends the field. The Strix change is enabled only after the launchpad deployment is verified.
- **Strix change `expose-simulation-stats`** returns `simulation` as described in the contract (`playersNow`, `playersPeak`, `points`, `interactions`; `max` across pods, never `sum`). Until it ships, every stats document has no `simulation` key and the section stays hidden.
- **Lanius change `measure-simulation`** provides the two aggregate instruments behind the figures. Until Mimir holds `lanius_simulated_players`, Strix reports `null`.
- **Clash with `clarify-threat-landscape` and `add-threat-grouping`** (both in flight). This change is written against the current `main`, where `THREAT_FAQ` already holds twelve entries and `tests/threats/faq.spec.ts` asserts twelve. It adds the thirteenth. Both in-flight changes edit `pages/threat-landscape/index.vue` and `layers/threats/utils/faq.ts`. This change must land after them, or be rebased on them; the task list checks the FAQ count and the overview order against the merged state.

## Impact

- `layers/threats/types.ts`: `ThreatSimulation` types and `simulation` on `ThreatStats`.
- `layers/threats/utils/parseThreatStats.ts`, `layers/threats/utils/contract.ts`: the optional key and the closed list of interaction keys.
- `layers/threats/utils/simulation.ts` (new): label keys and the curve helper call.
- `layers/threats/components/ThreatSimulation.vue` (new).
- `pages/threat-landscape/index.vue`: one section, placed between the totals and the time series.
- `layers/threats/utils/faq.ts`: one entry.
- `i18n/locales/de.json`, `en.json`: new keys.
- `tests/threats/`: new and changed unit tests; `tests/threats/faq.spec.ts` changes its count from twelve to thirteen.

No change to caching or to the browser-only fetch rule: the figures are requested in the browser after mount, like the other stats.
