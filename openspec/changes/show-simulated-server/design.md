# Design: Show the simulated server

## Context

The threat landscape (`add-threat-landscape-page`, shipped) reads `GET /v1/stats` in the browser after mount (`layers/threats/composables/useThreatStats.ts`). `parseThreatStats` (`layers/threats/utils/parseThreatStats.ts`) accepts exactly the contract keys plus the Strix 1.4.0 optional keys in `STATS_OPTIONAL_KEYS`, and rejects any other top-level key. The overview (`pages/threat-landscape/index.vue`) renders the totals with `ThreatStatTiles`, the time series with `ThreatSeriesChart` (inline SVG, `seriesPath`, a visually hidden table), and the rankings.

Repository facts (checked 2026-12-09 against `origin/main`):

- `tests/threats/parse-stats.spec.ts` asserts that an unknown top-level key (`surprise`) is rejected. That assertion stays; the new key is added to the optional list, not handled by loosening the check.
- `ThreatStatTiles` already shows a `null` value as "not available" and never as zero. It is reused for the two new tiles.
- `seriesPath(values, box)` (`layers/threats/utils/seriesPath.ts`) is a pure function that turns numbers into an SVG path. `ThreatSeriesChart` is bound to the two series `statusPings` and `logins`, so it is not reused as it stands.
- `THREAT_FAQ` (`layers/threats/utils/faq.ts`) has twelve entries on `main`; `tests/threats/faq.spec.ts` asserts twelve.
- `tests/threats/overview-order.spec.ts` checks the document order of marker components in the page template.

## Goals / Non-Goals

**Goals**

- The figures and the curve come from the same stats document as the rest of the overview, with the same range and cache behaviour.
- A missing or `null` simulation hides the whole section; a `null` player count is "not available", not zero.
- The stats parser stays strict: a malformed `simulation` object rejects the whole document.
- The page never shows a generated player name, an address or a session id.

**Non-Goals**

- No per-pod view, no sum across pods (Strix sends the maximum).
- No new chart library and no new endpoint.
- No change to the caching rules; the figures are browser-side like the other stats.

## Decisions

### D1. Placement: between the totals and the time series

**Context and problem statement:** the section is about the honeypot's own server, so it belongs with the figures that describe the server rather than with the bot rankings.

**Considered options:**

- **A. After the rankings, before the live feed.** Keeps the existing order untouched, but the curve of simulated players would sit below five ranking lists and far from the totals.
- **B. Between the totals and the time series.** The totals and the simulated-player tiles read as one group; the two curves sit next to each other.
- **C. Above the totals, right under the lead.** Puts a generated number before the observed figures, which the clarify change asks against.

**Decision outcome:** B. The overview order test (`tests/threats/overview-order.spec.ts`) keeps its relative order: the section sits after `ThreatStatTiles` and before `ThreatSeriesChart`.

### D2. Schema: optional, nullable, strict inside

`simulation` joins `STATS_OPTIONAL_KEYS`. Its value is checked as follows:

- `null` or a missing key: `simulation` is `null` in the parsed result, and the section is not rendered.
- An object must have exactly the keys `playersNow`, `playersPeak`, `points`, `interactions`.
- `playersNow` is a count or `null` (`null` means no sample in the last five minutes, not zero). `playersPeak` is a count.
- `points` is a list of at most `MAX_SERIES_POINTS` (1000) entries, each with exactly `t` and `players`; `t` is a timestamp and `players` a count or `null`. A `null` means a step without any sample and is kept as a gap, not coerced to `0`.
- `interactions` has exactly six entries in the fixed order `mention`, `whisper`, `reply`, `plugins`, `version`, `op_command`. Each has exactly `key` and `count`. A key outside the closed list rejects the document.

Rejecting the whole document follows the rest of the parser: a half-valid overview would show numbers that do not match the contract.

### D3. The curve: existing path helper, text alternative

The curve reuses `seriesPath` with a box of the same size as the existing chart. It is an inline SVG with an accessible name, and the same values sit in a visually hidden table (time, players), as `ThreatSeriesChart` does. An empty `points` list shows the caption and no curve. A `null` point splits the path into segments: the path is built per run of non-null points, so the line neither drops to zero nor connects across a gap. The table row for a gap reads "no sample".

### D3a. Age of the current value: relative to `generatedAt`

`playersNow` can be up to about ten minutes old (the sample window plus the Strix cache), so the tile is never labelled "live". The label is the age of the document: minutes between `generatedAt` and the render time, in both languages ("as of 4 min ago", "Stand: vor 4 Min."). The existing `relativeTime` helper (`layers/threats/utils/relativeTime.ts`) uses the same injected-`now` approach but returns Intl wording ("4 minutes ago", "vor 4 Minuten"), so the short forms need a small formatter next to it (task 2.3); it is not reused as it stands. Under one minute it reads "as of less than a minute ago" / "Stand: gerade eben". The label is computed from `generatedAt`, not from the browser's clock alone, so a cached document shows its real age.

A `null` `playersNow` shows a dash and "no current value" (de: "kein aktueller Wert") and no age label.

The six interaction counts are a text list (label and number), so the figures do not depend on colour or shape.

### D4. Labels: plain language, no generated names

The six kinds have one label each in German and English, for example "Chat mentions of a fake player" and "Plugin list requests" (de: "Chat-Erwähnungen eines Fake-Spielers", "Plugin-Abfragen"). The labels describe what a visitor did; they never name a player. The caption says the players are generated and are not real people. The FAQ entry explains the honeypot's pretence in two or three sentences.

### D5. FAQ: thirteenth entry, last

The new entry (`threats.faq.simulation.question` and `.answer`) is appended to `THREAT_FAQ`. Its answer says the honeypot pretends to be a busy Paper server, that the players are generated and not people, and that no name is shown. The FAQ keeps native disclosure markup and no `FAQPage` node (`tests/seo/retired-rich-results.spec.ts`).

## Risks

- **Field arrives before the launchpad release.** Mitigated by the deploy order in the proposal: the schema ships first and the Strix change is enabled after the launchpad deployment is verified. Until then the key is absent and the section is hidden.
- **Overlap with in-flight threat changes.** `index.vue` and `faq.ts` are edited by `clarify-threat-landscape` and `add-threat-grouping`. This change lands after them (task 0.3).
