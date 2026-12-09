# Tasks: show-simulated-server

**Ships as:** `feat(threats)`. Proposal pull request `docs(openspec): propose show-simulated-server`; code pull request `feat(threats): show the simulated server`, opened from the last task.

**Dependencies**

- `clarify-threat-landscape` and `add-threat-grouping` are merged, or this branch is rebased on them before the code starts. Both edit `pages/threat-landscape/index.vue` and `layers/threats/utils/faq.ts`; the FAQ count and the overview order tests are written against the merged state.
- The launchpad release of this change is deployed before the Strix change `expose-simulation-stats` is enabled. Launchpad rejects unknown fields.
- The code pull request contains no file under `openspec/`. Checkboxes are ticked in a follow-up pull request.
- Tests follow F.I.R.S.T.: no network, no sleeps, injected locale, fixtures only, no real addresses (documentation addresses, RFC 5737 and RFC 3849, only), no generated names in fixtures.
- Tests are written before the code they test (red, then green). Each red task names its test file.

## 0. Gates

- [ ] 0.1 (manual) Proposal pull request `docs(openspec): propose show-simulated-server` contains only `openspec/changes/show-simulated-server/`, with the tasks unchecked. Merged after review. Verification: `openspec validate show-simulated-server --strict` passes on `main`.
- [ ] 0.2 Gate: the dependencies above are merged, or this branch is rebased on them. Verification: `threats.faq` holds the entries that `clarify-threat-landscape` adds, and `pages/threat-landscape/index.vue` has the section order that change specifies.
- [ ] 0.3 Gate: the Strix change `expose-simulation-stats` is not enabled until this release is live. Verification: a stats document with `simulation` is accepted by the deployed launchpad in the preview (task 5.2) before Strix sends the field.
- [ ] 0.4 Capture fixture `tests/threats/fixtures/stats-simulation.json`: a seven-day stats document with a `simulation` object (`playersNow` 47, `playersPeak` 98, a few `points`, six `interactions` in the fixed order). Documentation addresses only; no player names. Verification: task 1.1 checks the properties.

## 1. Tests first (red)

- [ ] 1.1 Red: `tests/threats/simulation-fixtures.spec.ts` asserts the fixture uses only contract keys, the six interaction keys in order, at most 1000 points, and no name-like strings.
- [ ] 1.2 Red: `tests/threats/parse-stats.spec.ts` (extended): accepts a document without `simulation` (simulation is `null`); accepts `"simulation": null`; accepts `playersNow` of `null` with the object present (a dash is shown later, not a rejection); accepts a point with `players` of `null` as a gap; accepts the full fixture. Rejects an extra key inside `simulation`, a missing key inside `simulation`, five or seven interaction entries, the same six keys out of order, an unknown interaction key, a count that is a string or not an integer, a point with `players` of a string, `playersNow` of a string, and more than 1000 points. The existing rejection of `surprise` at top level stays.
- [ ] 1.3 Red: `tests/threats/simulation-series.spec.ts` (pure): the points map to a path through `seriesPath`; an empty list gives no path; a `null` point splits the path into two segments (points 52, null, 60) with no point at zero and no segment across the gap; the table rows match the points one to one, and a gap row reads "no sample" with no number.
- [ ] 1.3a Red: `tests/threats/simulation-age.spec.ts` (pure, injected clock): the label for `generatedAt` 12 minutes before the render time is "as of 12 min ago" (de "Stand: vor 12 Min."); under one minute it is "as of less than a minute ago" (de "Stand: gerade eben"); the label never contains "live" or "Live" in either language; `playersNow` `null` gives no age label.
- [ ] 1.4 Red: `tests/threats/simulation-labels.spec.ts`: each of the six kinds has a German and an English label key; the labels are plain language and contain no placeholder for a name.
- [ ] 1.5 Red: `tests/threats/simulation-section.spec.ts` (happy-dom, `// @vitest-environment happy-dom`): with a simulation, the heading, the two tiles, the caption, the age label, an SVG with an accessible name and six interaction counts as text are rendered; with `simulation` `null`, nothing of the section is rendered (no heading, no SVG); with `playersNow` `null` inside a present object, the tile shows a dash and "no current value" and not `0`, and no age label; with `points` empty, no SVG path is drawn.
- [ ] 1.6 Red: `tests/threats/overview-order.spec.ts` (extended): `<ThreatSimulation` is placed after `<ThreatStatTiles` and before `<ThreatSeriesChart`; it is guarded by `v-if` on the simulation; no `v-html` appears.
- [ ] 1.7 Red: `tests/threats/faq.spec.ts` (changed): the list has thirteen entries; the new entry is last; both locales hold its question and answer keys.
- [ ] 1.8 Red: `tests/i18n/message-keys.spec.ts` fails on the new keys until they exist in both `de.json` and `en.json`.
- [ ] 1.9 Verification (existing, stays green): `tests/seo/retired-rich-results.spec.ts` (no `FAQPage` literal), `tests/architecture/threats-layer.spec.ts`, `tests/architecture/request-independent-render.spec.ts`, `tests/threats/privacy-consistency.spec.ts`.

## 2. Domain layer (green)

- [ ] 2.1 Extend `layers/threats/types.ts` (type-only): `ThreatSimulation`, `ThreatSimulationPoint`, `ThreatSimulationInteraction`, and `simulation: ThreatSimulation | null` on `ThreatStats`.
- [ ] 2.2 Extend `layers/threats/utils/contract.ts` with the closed list of the six interaction keys in order, and `layers/threats/utils/parseThreatStats.ts`: add `simulation` to the optional keys and parse it strictly as in the spec. Make 1.2 green.
- [ ] 2.3 Implement `layers/threats/utils/simulation.ts`: the label key for each kind, the curve and table rows from `points` using `seriesPath` (gaps for `null`), and the age formatter for `playersNow` (injected `now`, short "as of N min ago" / "Stand: vor N Min." forms; the existing `relativeTime` keeps its Intl wording). Make 1.3, 1.3a and 1.4 green.

## 3. Components (green)

- [ ] 3.1 Implement `layers/threats/components/ThreatSimulation.vue`: the section heading, the caption, the age label of `playersNow` (from `generatedAt`), the two tiles through the existing `ThreatStatTiles`, the inline SVG curve with gaps, its accessible name and a visually hidden table, and the six counts as a text list. Make 1.3, 1.3a and 1.5 green.

## 4. Page, copy and FAQ (green)

- [ ] 4.1 Change `pages/threat-landscape/index.vue`: render `<ThreatSimulation v-if="figures?.simulation" ...>` between `<ThreatStatTiles>` and `<ThreatSeriesChart>`. Make 1.6 green.
- [ ] 4.2 Add the thirteenth entry to `layers/threats/utils/faq.ts` (`threats.faq.simulation.question` and `.answer`) as the last item. Make 1.7 green.
- [ ] 4.3 Add every new key to `i18n/locales/de.json` and `en.json`: the section title, the caption, the two tile labels, the age labels ("as of {minutes} min ago", "as of less than a minute ago"; de "Stand: vor {minutes} Min.", "Stand: gerade eben"), "no current value" (de "kein aktueller Wert"), "no sample" (de "keine Messung"), the six interaction labels, the curve's accessible name and table headings, and the FAQ question and answer. Make 1.8 green. The German wording is reviewed by a maintainer before release (manual).
- [ ] 4.4 Check that no key is left unused (`tests/i18n/unused-keys.spec.ts`).

## 5. Quality gates and verification

- [ ] 5.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`. Verification: all three green. `pnpm quality` does not rise above `quality-baseline.json`, and the baseline is not edited.
- [ ] 5.2 Browser check in the preview at 360 pixels and at desktop width, with the fixture document, with a document without `simulation`, and with a document whose `playersNow` is `null` and whose points contain a gap: the section shows in the first case, is absent in the second, shows a dash and "no current value" with a gap in the third; the age label reads relative to `generatedAt`; the curve has its text alternative; no horizontal page scroll. Screenshots go to the code pull request.
- [ ] 5.3 Live check after the Strix change is enabled (gate 0.3): the section shows the live numbers for the selected range, and it disappears when the simulation is off.

## 6. Open the code pull request (implementation ends here)

- [ ] 6.1 Open the code pull request from a branch of `main` with the title `feat(threats): show the simulated server`. The description uses the repository's pull request template if one exists, otherwise the sections of recent threat pull requests, in English, from the reader's point of view; it includes the results of 5.1 to 5.3 and the status of the German wording review. It contains no file under `openspec/` and no session attribution line. Verification: CI is green, and `git diff --name-only origin/main` shows no path starting with `openspec/`.
