# Tasks: clarify-threat-landscape

**Ships as:** `feat(threats)`. Proposal pull request `docs(openspec): propose clarify-threat-landscape`; code pull request `feat(threats): lead with the numbers and show login usernames`, opened from the last task.

**Dependencies**

- `add-threat-landscape-page` is merged (its requirements are modified here) and `add-threat-grouping` is merged or its JSON-LD tasks (10.2 and the JSON-LD part of 10.3) are dropped before this code starts. Its feed rows (one per address) are the baseline.
- Strix change `expose-login-identity` is released and routed. Sessions carry `username` (string, may be `""`), `clientUuid` (8 hex characters or `null`) and `clientUuidKind` (`"offline"`, `"other"` or `null`). Needed before task 4.6 is verified live; until then fixtures shaped after the contract prove the behaviour.
- The code pull request contains no file under `openspec/`. Checkboxes are ticked in a follow-up pull request.
- Tests follow F.I.R.S.T.: no network, no sleeps, injected locale, fixtures only, no real addresses (documentation addresses, RFC 5737 and RFC 3849, only).
- Tests are written before the code they test (red, then green). Each red task names its test file.

## 0. Gates

- [ ] 0.1 (manual) Proposal pull request `docs(openspec): propose clarify-threat-landscape` contains only `openspec/changes/clarify-threat-landscape/`, with the tasks unchecked. Merged after review. Verification: `openspec validate clarify-threat-landscape --strict` passes on `main`.
- [ ] 0.2 Gate: `expose-login-identity` answers. Verification: `curl -sS "https://api-lanius.onelitefeather.net/v1/bots?limit=1"` returns a bot whose sessions carry the three fields, with values matching the contract. Recorded in the code pull request before task 4.6 is verified live.
- [ ] 0.3 Capture fixtures `tests/threats/fixtures/bot-login-identity.json` (one bot with three sessions: a name, an empty name, a null name; UUID kinds `offline`, `other` and `null`) using documentation addresses only. Verification: task 1.1 checks the properties.

## 1. Tests first (red)

- [ ] 1.1 Red: `tests/threats/login-identity-fixtures.spec.ts` asserts the fixture uses only contract keys, documentation addresses, and the three username shapes and three kinds.
- [ ] 1.2 Red: `tests/threats/parse-bots.spec.ts` (extended) accepts a session with `username` `""`, `null` and a name; `clientUuid` of eight hex characters and `null`; `clientUuidKind` of `offline`, `other` and `null`. It rejects a `clientUuid` of seven or nine characters or with a non-hex character, a `clientUuidKind` of any other value, and a username that is not a string or `null`.
- [ ] 1.3 Red: `tests/threats/bot-text.spec.ts` (extended): with an empty string and an `emptyLabel`, the label is rendered in a span with `italic` and `text-on-surface-variant`; with an empty string and no label, nothing is rendered; `null` renders nothing with or without a label; a name with a control character keeps its visible form.
- [ ] 1.4 Red: `tests/threats/client-identity.spec.ts` (pure function): `shortenUuid('1a2b3c4d' + …)` gives `1a2b3c4d…`; `null` gives `null`; `kindLabel('offline', 'de')` is "Offline-UUID passend zum Namen" and `('other', 'en')` is "own UUID"; `null` kind gives `null`; an unknown kind is not accepted.
- [ ] 1.5 Red: `tests/threats/bot-timeline.spec.ts` (happy-dom, `// @vitest-environment happy-dom`): each session header shows its username through `BotText`; an empty name shows "(leer)" in German and "(empty)" in English with the marker class; a `null` name shows no marker; the UUID appears as `1a2b3c4d…` with its kind label; a `null` UUID shows nothing; the full UUID never appears in the rendered text.
- [ ] 1.6 Red: `tests/threats/feed-rows.spec.ts` (extended) and `tests/threats/bot-table.spec.ts` (extended): the feed row and the list row show the usernames under the label "Logins as" / "Login als", through `BotText`, with the empty marker; an address without usernames shows the "none" text.
- [ ] 1.7 Red: `tests/threats/minecraft-versions.spec.ts`: change the two assertions for 999 to "Protokoll 999 (unbekannt)" and "protocol 999 (unknown)"; `-1` and known numbers are unchanged; the three places that show a number (ranking, session, facet) use the same function (a test that calls each with 999 and compares the text).
- [ ] 1.8 Red: `tests/threats/faq.spec.ts` (extended): twelve entries; the new question key exists in both locales; the eleven existing keys are unchanged; no answer states that a UUID identifies a person.
- [ ] 1.9 Red: `tests/threats/overview-order.spec.ts`: reads `pages/threat-landscape/index.vue` and asserts that the lead comes first, then the range chips, the totals, the series, the rankings, the feed, the facets, the links, the credit and last the FAQ (document order of the component names); asserts that no `v-html` appears.
- [ ] 1.10 Red: `tests/i18n/message-keys.spec.ts` (existing) fails on the new keys until they exist in both `de.json` and `en.json`.
- [ ] 1.11 Verification (existing, stays green): `tests/seo/retired-rich-results.spec.ts` passes with no `FAQPage` literal in any source file; `tests/architecture/threats-layer.spec.ts` and `request-independent-render.spec.ts` pass.

## 2. Domain layer (green)

- [ ] 2.1 Extend `layers/threats/types.ts`: `BotSession` keeps `username` and gains `clientUuid: string | null` and `clientUuidKind: 'offline' | 'other' | null` (type-only exports).
- [ ] 2.2 Extend `layers/threats/utils/parseBots.ts` for 1.2. Make 1.2 green.
- [ ] 2.3 Implement `layers/threats/utils/clientIdentity.ts`: `shortenUuid` and `kindLabel` (pure, locale as a parameter). Make 1.4 green.
- [ ] 2.4 Change `layers/threats/utils/minecraftVersions.ts` so `protocolLabel` returns the "(unbekannt)" / "(unknown)" suffix for an unknown number. Make 1.7 green; `resolveVersion` unchanged.

## 3. Components (green)

- [ ] 3.1 Change `layers/threats/components/BotText.vue` to take an optional `emptyLabel` (for `""` only). Make 1.3 green.
- [ ] 3.2 Change `layers/threats/components/BotTable.vue` (the list and the feed) to show the usernames under "Logins as" through `BotText` with the empty marker. Make 1.6 green.
- [ ] 3.3 Change `layers/threats/components/BotTimeline.vue`: session header shows username, shortened UUID and kind label; the labels come in through the existing `labels` prop. Make 1.5 green.
- [ ] 3.4 Shorten the feed caption: `ThreatActivityFeed.vue` and `ThreatFacets.vue` show one caption line each (labels only; the text lives in i18n).

## 4. Page, copy and FAQ (green)

- [ ] 4.1 Change `pages/threat-landscape/index.vue`: lead of at most three sentences (the existing key is rewritten), then range chips, totals, series, rankings, feed, facets, the two links, the DB-IP credit, and the FAQ last. Make 1.9 green.
- [ ] 4.2 Change `layers/threats/components/ThreatFaq.vue` only if needed for the new position; keep the native `details`.
- [ ] 4.3 Add the twelfth entry (`threats.faq.identity.question` and `.answer`) to `layers/threats/utils/faq.ts`. Make 1.8 green.
- [ ] 4.4 Add every new key to `i18n/locales/de.json` and `en.json`: the lead, the caption lines, "Logins as", the empty marker, the UUID label and the kind labels, the twelfth FAQ entry, the "(unbekannt)" / "(unknown)" suffix if it is a key. Make 1.10 green. The German wording is reviewed by a maintainer before release (manual).
- [ ] 4.5 Check that no existing key is left unused (`tests/i18n/unused-keys.spec.ts`), including the old lead text if it is replaced.
- [ ] 4.6 Verify live after `expose-login-identity` is released (gate 0.2): a bot with an empty and a non-empty name shows both correctly; a session with an offline UUID shows the offline label.

## 5. Quality gates

- [ ] 5.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`. Verification: all three green. `pnpm quality` does not rise above `quality-baseline.json`, and the baseline is not edited.
- [ ] 5.2 Run `pnpm build` with `NODE_ENV=production`. Verification: the build passes; the overview's HTML has no `application/ld+json` `FAQPage` node.
- [ ] 5.3 Browser check at 360 pixels and at desktop width against the preview: the first screen shows the lead and the first figure; the FAQ is last and collapsed; the empty and missing username markers differ; no horizontal page scroll. Screenshots go to the code pull request.

## 6. Open the code pull request (implementation ends here)

- [ ] 6.1 Open the code pull request from a branch of `main` with the title `feat(threats): lead with the numbers and show login usernames`. The description follows the repository's pull request template if one exists (the repository has none at the time of writing; use the sections of recent threat pull requests), in English, from the reader's point of view, and includes the gate evidence of 0.2, the results of 5.1 to 5.3 and the status of the translation review. It contains no file under `openspec/` and no session attribution line. Verification: CI (`build`, `quality`, `test`) is green, and `git diff --name-only origin/main` shows no path starting with `openspec/`.
