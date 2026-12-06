# Design: Clarify the threat landscape

## Context

`add-threat-landscape-page` shipped the overview, the bot list and the bot detail. `add-threat-grouping` (in flight) changes the feed to one row per address read from the bot list. The maintainer's review of the overview found that the honeypot explanation comes first and is long, that the overview does not lead to the numbers, and that login attempts do not show which username they used.

Repository facts (launchpad, checked 2026-12-06, against `origin/main`):

- **Overview order today** (`pages/threat-landscape/index.vue`): title and `threats.overview.lead`; then `<ThreatFaq />` (eleven native `details` entries, `layers/threats/utils/faq.ts`); then the range chips and the freshness line; the totals tiles; the time series; five rankings (countries, brands, commands, protocols, payloads); `ThreatFacets`; the live feed with a paragraph of description; two buttons to the bot list and the groups page; `ThreatDbIpCredit`. So the FAQ sits between the lead and the numbers, which is the structure the maintainer describes.
- **FAQ markup**: already native `details` and `summary`, no script. No `FAQPage` node: `tests/seo/retired-rich-results.spec.ts` bans the literal in `layers/`, `pages/`, `layouts/` and `app.vue`.
- **Usernames today**: the bot list and the feed render `BotSummary.usernames`, a set of names per address, through `BotText` in `BotTable.vue`. The bot detail renders `usernames` in `BotFacts.vue`. Session objects (`BotSession`) carry a `username` field in `layers/threats/types.ts` and `parseBots.ts` already validates it with `isNullableText`; the empty string passes `isText`. Nothing renders `session.username` yet.
- **`BotText.vue`** renders any string through `displayText` and renders nothing only for `null` or `undefined`. An empty string renders an empty span: a silent gap.
- **Protocol numbers today**: `protocolLabel(n, locale)` in `layers/threats/utils/minecraftVersions.ts` returns `"<range> (<n>)"` for a known number, `"unknown / status ping without version (-1)"` for `-1`, and `"Protokoll <n>"` / `"protocol <n>"` for any other number. It is called from the overview's protocol ranking (`pages/threat-landscape/index.vue`), from the bot detail's session version (`pages/threat-landscape/bots/[ip].vue`) and from the facet rows (`layers/threats/utils/facets.ts`). No caller hides an unknown number, so the page shows it today, but without the word "unknown". `tests/threats/minecraft-versions.spec.ts` asserts the current strings.

## Goals / Non-Goals

**Goals**

- A visitor reads what the page is, then the numbers, without scrolling past text.
- Each login attempt shows the username it used, in the feed and in the bot detail.
- An empty username and an absent one are visibly different.
- A shortened client UUID and its kind are shown with a plain explanation.
- An unknown protocol number says it is unknown.
- The architecture and SEO rules hold: no `FAQPage`, no `v-html`, no `route.query` in render, bot text only through `BotText`.

**Non-Goals**

- No change to the Strix API and no new bot-list field. The feed uses the username set the bot list already returns.
- No full client UUID: the API sends 8 characters and the page does not reconstruct the rest.
- No new chart, no new page, no change to the filters or the range selector.
- No change to the FAQ wording except the new entry; the existing eleven answers are not rewritten here.

## Decisions

### D1. The overview leads with two or three sentences, then the numbers

**Context and problem statement:** the FAQ sits above the numbers and the lead is one long paragraph. The maintainer wants the page to say what it is and then show the numbers.

**Decision drivers:**

- The first screen on a phone shows the lead and the first figures.
- The lead must still carry the limit that the figures describe one server address, which `add-threat-landscape-page` requires before the first figure.
- The explanation is not lost: the honeypot, scope and passwords entries already answer it in the FAQ at the bottom.

**Considered options:**

- **A. Keep the FAQ above the numbers and shorten it.** Still text before the figures; the maintainer's complaint stays.
- **B. Lead of two or three sentences, then the numbers, the chart and the feed; the FAQ at the bottom, collapsed.** Chosen.
- **C. Move the lead into a modal or a collapsed block.** Hides the limit behind a click; not acceptable under the existing requirement.

**Decision outcome:** B. The new lead, in German and English, states: what the page is (a Minecraft honeypot that records what bots do); that the figures describe one server address and not the whole internet; that a listed address is a source of scans. The text is at most three sentences. The existing `threats.overview.lead` key is rewritten to that, and the longer method text is answered by the FAQ.

The section order after the lead is: range chips with the freshness line; totals; time series; rankings; live feed; facets; the two links; the DB-IP credit; then the FAQ. The feed and facet descriptions are each one caption line. No paragraph sits between two figures.

**Consequences:**

- The FAQ is no longer near the top; a visitor who wants the method scrolls to the bottom. The lead links to the FAQ's first entry ("What is a honeypot?") with an in-page anchor so the method is one click away.
- The FAQ component is rendered last and keeps its native disclosure, so it works without script.

### D2. Login usernames are rendered through `BotText`, with a marker for the empty string

**Context and problem statement:** `BotText` treats `""` as text and renders an empty span, so an empty username looks like a missing one. The user asked that an empty username show a localised "(leer)" / "(empty)" and that `null` show nothing.

**Decision drivers:**

- `BotText` stays the one place bot text is rendered (`add-threat-landscape-page`).
- The marker is a fixed, translated label, not bot text, so it does not go through `displayText`.
- The marker must look different from a value: a distinct style, not a colour alone.

**Considered options:**

- **A. Each caller checks for `""` and renders its own marker.** Repeats the rule in three components.
- **B. `BotText` takes an optional `emptyLabel` prop.** When the text is `""` and the label is set, the component renders the label, italic and in the `on-surface-variant` role; when the label is not set, it renders nothing as before. `null` and `undefined` render nothing in every case. Chosen.
- **C. Replace `""` with `null` in the parser.** Loses the distinction the maintainer asked for.

**Decision outcome:** B. The timeline and the feed pass `emptyLabel` from the page's labels. The marker has `text-on-surface-variant` and `italic` and no colour of its own, so the design-system rule holds.

**Consequences:**

- `BotText` gains one prop; its existing tests stay valid and gain cases for `""` and `null` with and without a label.
- The usernames set in the bot detail facts (`BotFacts.vue`) and in the bot list keeps its current rendering; the marker applies only where a username is one login attempt's own value.

### D3. The feed row shows the usernames of the address, labelled as logins

**Context and problem statement:** the feed row is one bot per address (`add-threat-grouping` D1). The bot list gives a set of usernames per address (`BotSummary.usernames`), not the username of each login. The maintainer asked for the username of each login attempt.

**Decision drivers:**

- No new Strix field in this change; the bot list already returns usernames.
- The per-login pairing (which name went with which attempt and time) exists only in the session data of the bot detail.
- The feed must not claim a pairing the data does not carry.

**Considered options:**

- **A. Read `GET /v1/activity` again for the feed, so each row is one login session with its username.** Reverses `add-threat-grouping` D1 and brings back one row per session.
- **B. Add a `lastUsername` field to the bot list in Strix.** A new contract outside this change, and it still gives one name, not each login.
- **C. Show the address's usernames in the feed row, labelled "Logins as" / "Login als", and show each login's own username in the bot detail timeline.** Chosen.

**Decision outcome:** C. The feed row labels the existing `usernames` as the names the address logged in with, through `BotText` (with the empty marker of D2 for `""`). The bot detail shows, for each session, the username of that session and the time of its login event.

**Consequences:**

- The feed does not show the pairing of name and time. Visitors who need it open the bot detail. The maintainer may still want a per-login feed; that would be a follow-up change that reads sessions from Strix, and it is listed as an open question.
- The label "Logins as" makes clear the names are the address's login names.

### D4. The bot detail shows each session's username and client identity

**Context and problem statement:** the session timeline lists the events of each session but not the identity used in it. `expose-login-identity` adds `username`, `clientUuid` and `clientUuidKind` to each session.

**Decision outcome:**

- Each session header shows its username through `BotText` with the marker of D2. A session without a login event has a `null` username and shows nothing.
- Each session header shows the client UUID shortened: 8 hex characters and an ellipsis (`1a2b3c4d…`), in a monospace span with `title` set to the same text (no second copy of the UUID is rendered). A `null` UUID shows nothing.
- Each session header shows the kind as a label next to the UUID: `offline` becomes "Offline-UUID passend zum Namen" / "offline UUID matching the username"; `other` becomes "eigene UUID" / "own UUID"; `null` shows nothing.
- The parser accepts the UUID only as 8 lowercase or uppercase hexadecimal characters or `null`; any other value makes that bot document invalid, as the other contract checks do. The page never renders a value the parser did not accept.

**Consequences:**

- A session row carries three new facts; the timeline stays readable because they sit in the session header, not in each event.
- Fixtures for these fields are shaped after the `expose-login-identity` contract; the live check waits for the Strix release.

### D5. Why the UUID is shortened, and what the FAQ says

**Context:** in offline mode, the server derives a player's UUID from the username. The same name always gives the same UUID, so the UUID tells a visitor whether two attempts used the same name in the same way; it does not identify a person. A full UUID is long and makes the timeline hard to scan, and the API sends only 8 characters.

**Decision outcome:** the page shows the 8 characters the API sends, with an ellipsis, and says in the FAQ that offline UUIDs are derived from the name and that the short form is enough to compare sessions. The FAQ entry does not claim that a UUID identifies a person; it says the UUID matching the name means the client used the name's default UUID, and an "own UUID" means it did not.

The new FAQ entry is the twelfth in `layers/threats/utils/faq.ts`; the eleven existing entries keep their keys and content.

### D6. Unknown protocol numbers are labelled, not hidden

**Current behaviour (checked):** `protocolLabel` returns "Protokoll <n>" / "protocol <n>" for a number the table lacks. This text is shown in the overview's protocol ranking, the bot detail's session version and the facet rows. Nothing hides the number, but the text does not say that the version is unknown, so a reader cannot tell it from a version name that is simply missing from the wording.

**Decision outcome:** `protocolLabel` returns "Protokoll <n> (unbekannt)" / "protocol <n> (unknown)" for an unknown number. `-1` keeps its status-ping label. Known numbers keep "<range> (<n>)". The facets and the ranking use the same function, so no caller changes. `resolveVersion` does not change: the query `version:` token still rejects an unknown name, which is a query error, not a display.

**Consequences:**

- `tests/threats/minecraft-versions.spec.ts` changes its two assertions for 999 (from "Protokoll 999" to "Protokoll 999 (unbekannt)" and "protocol 999 (unknown)").
- The table itself is unchanged in this change; keeping it current stays with `add-threat-grouping` task 8.3.

### D7. The FAQ has no JSON-LD

**Context:** `add-threat-grouping`'s `threat-faq` delta asks for a `FAQPage` node. Google retired FAQ rich results, and `tests/seo/retired-rich-results.spec.ts` on `main` bans the literal. Both cannot hold.

**Decision outcome:** the `FAQPage` requirement is removed in this change's delta (REMOVED, with the reason). The FAQ stays visible `details` markup only. `add-threat-grouping` drops its JSON-LD tasks (10.2, the JSON-LD part of 10.3) before its code pull request. The retired-rich-results test is not changed.

## Risks

- **Strix contract drift.** If `expose-login-identity` ships a different shape for `clientUuid` (length, case) the parser rejects the document. Mitigation: the fixture tests fix the shape, and the live check (gate 0.2) runs before the code pull request is merged.
- **Feed pairing gap (D3).** Visitors may expect per-login rows in the feed. Mitigation: the label says what the feed shows; the bot detail carries the pairing. Open question below.
- **Overview layout at 360 pixels.** Moving the FAQ and shortening the text changes the first screen. Mitigation: browser check at 360 and desktop widths (task 7.2).

## Open questions

- Should the feed show one row per login (sessions) instead of per address? D3 keeps per address; a per-login feed reverses `add-threat-grouping` D1 and needs a decision from the maintainer.
- Wording of the German lead and the FAQ entry is reviewed by a maintainer before release (manual, as in `add-threat-landscape-page`).
