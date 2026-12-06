# Proposal: Clarify the threat landscape: numbers first, usernames visible

Shipped as `feat(threats)`. Code pull request title: `feat(threats): lead with the numbers and show login usernames`.

## Why

The maintainer tried the threat landscape overview and reported three problems:

- **The explanation of the honeypot is too confusing, and the structure overwhelms the visitor before the overview.** The overview opens with the full FAQ (eleven questions) above the range selector, the totals and the feed. A visitor who wants the numbers has to scroll past the method text first.
- **The login attempts do not say which username they used.** The feed and the bot detail show usernames only as a set per address. A visitor cannot see which name a given login attempt tried, which is the most telling fact of a login attempt.
- **Login sessions carry identity fields that the site does not show.** The Strix change `expose-login-identity` gives every session a `username`, a shortened client UUID and its kind (offline or other). The bot detail has no place for them yet, and nothing explains why a UUID is shortened or what an offline UUID means.

BLUF: the overview leads with two or three sentences and then the numbers, the chart and the live feed; the FAQ moves to the bottom with its entries collapsed. Login attempts show their username in the feed and in the bot detail. Sessions show the shortened client UUID and its kind. A protocol number that the version table does not hold is labelled as unknown, not shown as a bare number.

## What Changes

- **Overview structure.** The top of `/<locale>/threat-landscape` is the title and a lead of two or three sentences: what the page is (a Minecraft honeypot that records what bots do) and that its figures describe one server address. Directly after it come the range selector, the totals, the time series, the rankings and the live feed. Between the numbers there are no text blocks; the feed and facet descriptions shrink to one caption line each. The FAQ moves to the bottom of the page, after the links to the bot list and the groups page, with every entry collapsed (native `details` and `summary`). The eleven entries keep their content.
- **FAQ addition.** One new entry explains usernames and client UUIDs in offline mode and why the UUID is shortened. The FAQ stays free of `FAQPage` markup; `tests/seo/retired-rich-results.spec.ts` keeps enforcing that.
- **Login usernames.** A login attempt in the live feed row and in the bot detail session timeline shows its username through `BotText`. An empty username (`""` from the API) renders a localised marker "(leer)" / "(empty)", styled distinctly. A `null` username renders nothing.
- **Client identity in sessions.** The bot detail timeline shows the shortened client UUID (8 hex characters followed by an ellipsis, e.g. `1a2b3c4d…`) and `clientUuidKind` as a localised label: "Offline-UUID passend zum Namen" (de) / "offline UUID matching the username" (en), and "eigene UUID" (de) / "own UUID" (en). A `null` UUID renders nothing.
- **Unknown protocol versions.** Wherever a protocol number is shown and the number is not in `minecraftVersions.ts`, the page shows "Protokoll <n> (unbekannt)" / "protocol <n> (unknown)" instead of the current bare "Protokoll <n>" / "protocol <n>". Nothing is hidden today; see the design for the current behaviour.
- **Tests** as listed in `tasks.md`: unit tests for the version fallback and for username and identity rendering; the existing SEO tests stay green.

Out of scope: changing the Strix API; adding a per-login field to the bot list row; a second FAQ or a new page; changing the stage, country or AS filters.

## Dependencies

- **Strix change `expose-login-identity`** is released and routed before the code pull request is verified live. Sessions carry `username` (string, may be `""`), `clientUuid` (8 hex characters or `null`) and `clientUuidKind` (`"offline"`, `"other"` or `null`). Until then the code is built against fixtures shaped after the contract.
- **Archiving**: the `threat-landscape-page` capability has no main spec yet (`add-threat-landscape-page` is not archived), so `openspec validate --strict` notes that the MODIFIED block has no target. The MODIFIED block applies once `add-threat-landscape-page` is archived; until then the block is informative.
- **Change `add-threat-grouping`** (in flight) changes the feed to one row per address and changes the FAQ's requirements. This change is written against the current `main`, where the feed already reads the bot list. Two of `add-threat-grouping`'s requirements conflict with this change and are superseded here (see below).

## Conflicts with `add-threat-grouping`

- Its `threat-faq` delta requires a schema.org `FAQPage` node (its tasks 10.2 and 10.3). That conflicts with the retired-FAQ rule in `tests/seo/retired-rich-results.spec.ts`, which is already on `main`. This change removes the JSON-LD requirement (see `specs/threat-faq/spec.md`, REMOVED). `add-threat-grouping` must drop tasks 10.2 and 10.3's JSON-LD part before its code pull request, or the two changes fail each other's tests.

## Impact

- `pages/threat-landscape/index.vue`: order of sections; FAQ moved to the bottom.
- `layers/threats/components/ThreatFaq.vue`, `layers/threats/utils/faq.ts`: one more entry; the position moves.
- `layers/threats/components/BotText.vue`: an optional marker for the empty string.
- `layers/threats/components/BotTimeline.vue`, `layers/threats/components/ThreatActivityFeed.vue` and `BotTable.vue`: username and client identity rendering.
- `layers/threats/types.ts`, `layers/threats/utils/parseBots.ts`: the session fields `clientUuid` and `clientUuidKind`.
- `layers/threats/utils/minecraftVersions.ts`: the unknown label.
- `i18n/locales/de.json`, `en.json`: new keys.
- `tests/threats/`: new and changed unit tests.

No change to `layers/threats` boundaries or to the caching rules: the new text is rendered from the same browser-fetched data.
