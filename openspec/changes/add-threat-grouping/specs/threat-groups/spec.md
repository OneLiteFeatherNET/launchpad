# threat-groups Specification

## Purpose

Visitors of onelitefeather.net can see which networks (autonomous systems) and which countries the honeypot's bots come from, how many bots and sessions each has, and can open a group to see its bots. Groups are counted by the Strix API over all bots, and the page is public and indexable in both languages.

## ADDED Requirements

### Requirement: The groups page exists in both languages at a fixed path

THE website SHALL serve the groups page at `/de/threat-landscape/groups` and `/en/threat-landscape/groups`. The page SHALL be titled "Netze und Länder" in German and "Networks and countries" in English, and SHALL contain exactly one top-level heading with that title.

#### Scenario: German page

- **WHEN** `/de/threat-landscape/groups` is opened
- **THEN** the page responds with status 200
- **AND** its one top-level heading is "Netze und Länder"

#### Scenario: English page

- **WHEN** `/en/threat-landscape/groups` is opened
- **THEN** the page responds with status 200
- **AND** its one top-level heading is "Networks and countries"

### Requirement: A toggle switches the groups between network and country

THE groups page SHALL offer a toggle with the two options "AS" (network) and "Land" / "Country". The selected option SHALL be exposed with `aria-checked` or `aria-pressed` and SHALL be reachable by keyboard. Switching the toggle SHALL request the groups for the new grouping.

#### Scenario: Default grouping

- **WHEN** the groups page is opened
- **THEN** the groups are shown by network

#### Scenario: Switch to country

- **WHEN** "Land" / "Country" is selected
- **THEN** the page requests `GET /v1/groups?by=country`
- **AND** the table shows the country groups and their columns

#### Scenario: Keyboard

- **WHEN** the toggle has focus and Space or Enter is pressed on an option
- **THEN** that grouping is selected

### Requirement: The groups table is fetched from the groups endpoint

THE groups page SHALL request `GET /v1/groups?by=asn|country&sort=bots|sessions|last_seen&limit=50` from the browser after the page has mounted, and SHALL show one row per group with the group's label, bots, sessions, first seen, last seen and furthest stage reached. The default sort SHALL be by bots, then by sessions.

IF the response holds 50 groups, THEN the page SHALL state that only the first 50 groups are shown.

#### Scenario: Row content

- **GIVEN** the endpoint returns a group with 12 bots and 40 sessions
- **WHEN** the table is shown
- **THEN** the row shows 12 bots and 40 sessions
- **AND** the row shows the first-seen and last-seen times and the furthest stage

#### Scenario: Limit stated

- **GIVEN** the endpoint returns 50 groups
- **WHEN** the table is shown
- **THEN** the page states that only the first 50 groups are shown

#### Scenario: Sort

- **WHEN** the sessions column header is activated
- **THEN** the request carries `sort=sessions`
- **AND** the header carries `aria-sort`

#### Scenario: Browser-side fetch

- **WHEN** the HTML of the groups page is read
- **THEN** it contains no group, no network name, no country count and no address

### Requirement: Unknown groups are labelled

THE group with key `unknown` SHALL be shown with the label "unbekannt" in German and "unknown" in English, and SHALL NOT be linked to a filtered bot list, because the bot list cannot filter on it.

#### Scenario: Unknown network

- **GIVEN** the endpoint returns a group with key `unknown` and `by=asn`
- **WHEN** the row is shown
- **THEN** its label is the unknown label

#### Scenario: No filtered link for unknown

- **GIVEN** a group with key `unknown` is expanded
- **WHEN** its bots are shown
- **THEN** the "show all" link leads to the unfiltered bot list
- **AND** the page states that the list is not filtered

### Requirement: A group row expands to show its bots

EACH group row SHALL have a disclosure control that expands the row to show up to 20 bots of that group. The control SHALL be a button with `aria-expanded` and `aria-controls`, and SHALL be operable with Enter and Space.

#### Scenario: Expand with keyboard

- **GIVEN** a group row is collapsed
- **WHEN** its disclosure button has focus and Enter is pressed
- **THEN** the row expands
- **AND** the button carries `aria-expanded="true"`

#### Scenario: Limit of twenty

- **GIVEN** the group has 35 bots
- **WHEN** the row is expanded
- **THEN** 20 bots are shown
- **AND** a link "alle anzeigen" / "show all" leads to the bot list pre-filtered by that group

#### Scenario: Failure in the expansion

- **GIVEN** the bots request fails
- **WHEN** the row is expanded
- **THEN** the expansion shows an unavailable message with a retry control
- **AND** the group row stays visible

### Requirement: An expansion loads the bots of its group once

ON the first expansion of a group the page SHALL request `GET /v1/bots?asn=<n>&limit=20` for a network group or `GET /v1/bots?country=<cc>&limit=20` for a country group. Later expansions of the same group SHALL reuse the loaded bots and SHALL send no request.

#### Scenario: Request on first expansion only

- **GIVEN** a group row was expanded and collapsed
- **WHEN** it is expanded again
- **THEN** no second request is sent for that group

#### Scenario: Invalid key sends no request

- **GIVEN** a network group whose key is not digits only
- **WHEN** the row is expanded
- **THEN** no request is sent
- **AND** the row says that its bots are not available

### Requirement: Expanded bots use the bot row component

EACH bot in an expansion SHALL show its address as a link to its detail page, its last-seen time, its sessions and its furthest stage, using the same row component as the bot list.

#### Scenario: Bot row in an expansion

- **GIVEN** an expanded group contains a bot
- **WHEN** the expansion is shown
- **THEN** the bot's address links to its detail page
- **AND** the row shows its last-seen time, sessions and furthest stage

### Requirement: The show-all link opens the bot list pre-filtered

THE "show all" link of a network group SHALL lead to `/<locale>/threat-landscape/bots?asn=<n>`, and the link of a country group SHALL lead to `/<locale>/threat-landscape/bots?country=<cc>`. The bot list applies the filter after mount, as defined in the threat landscape page's requirement on URL filters.

#### Scenario: Network link

- **GIVEN** a network group with AS number 64500
- **WHEN** its "show all" link is read
- **THEN** it points to `/en/threat-landscape/bots?asn=64500` for the English page

#### Scenario: Country link

- **GIVEN** a country group with the key `DE`
- **WHEN** its "show all" link is read
- **THEN** it points to `/de/threat-landscape/bots?country=DE`

### Requirement: Groups are linked from the overview and the bot list

THE overview and the bot list SHALL each link to the groups page with a visible link in the page's text.

#### Scenario: Overview link

- **WHEN** the overview is read
- **THEN** it contains a link to the groups page of the same locale

#### Scenario: Bot list link

- **WHEN** the bot list is read
- **THEN** it contains a link to the groups page of the same locale

### Requirement: The groups page is indexable and in the sitemap

THE groups page SHALL be indexable, SHALL carry a meta description in the page language, and SHALL appear in the sitemap for both locales with the alternate link to the other language.

#### Scenario: Sitemap

- **WHEN** the sitemap is read
- **THEN** it contains `/de/threat-landscape/groups` and `/en/threat-landscape/groups`
- **AND** each entry carries the alternate link to the other locale

#### Scenario: Robots

- **WHEN** the groups page is requested
- **THEN** its robots meta tag does not contain `noindex`

### Requirement: Group figures are never cached in the HTML

THE groups page SHALL NOT render any group figure, network name, country count, address or bot text on the server. The page's HTML, cached at the edge under the freshness rule of `/en/**` and `/de/**`, SHALL contain the method text and the loading state only.

#### Scenario: Cached shell

- **WHEN** the HTML of the groups page is read
- **THEN** it contains no group row, no group count and no bot address

### Requirement: Network names are plain text

THE AS organisation names and country names SHALL be rendered as interpolated plain text. They SHALL NOT be rendered as HTML, and SHALL NOT be linked. Bot-supplied text is never shown on this page except through the bot rows, which use `BotText`.

#### Scenario: Organisation name with markup

- **GIVEN** an AS organisation name contains an HTML tag
- **WHEN** the group row is shown
- **THEN** the tag is visible as text
- **AND** the row contains no element created from that tag

### Requirement: Errors and empty results are explicit

IF the groups endpoint fails, THEN the page SHALL show the unavailable state with a retry control and SHALL NOT show a table of zero groups.

IF the endpoint returns no groups, THEN the page SHALL show the empty state.

IF the endpoint is not yet routed (HTTP 404 or a network error before any response), THEN the page SHALL show the unavailable state, and the rest of the threat landscape SHALL work.

#### Scenario: Unavailable

- **GIVEN** the groups request fails
- **WHEN** the page is shown
- **THEN** the unavailable state with a retry control is shown
- **AND** no zero-row table is shown

#### Scenario: Empty

- **GIVEN** the endpoint returns an empty list
- **WHEN** the page is shown
- **THEN** the empty state is shown

### Requirement: The groups page carries the honesty notes of the threat landscape

THE groups page SHALL state that the groups count the addresses the honeypot saw, that a network is the source of scans and not a judgement about the organisation behind it, and that the counts are as of the time shown in `generatedAt`.

#### Scenario: Time of the figures

- **WHEN** the table is shown
- **THEN** the page shows the time from `generatedAt` in Europe/Berlin
- **AND** the freshness line states that the figures are as of that time

#### Scenario: No verdict

- **WHEN** the groups page is read
- **THEN** it states that a listed network is a source of scans, not a verdict about it

### Requirement: Credit and text exist in German and English

THE groups page SHALL carry the DB-IP credit with a link, as the other threat landscape pages do, and every visible text SHALL exist in German and English.

#### Scenario: Credit

- **WHEN** the groups page is read
- **THEN** it contains the DB-IP credit with a link to the DB-IP site

#### Scenario: Translated labels

- **WHEN** the German and the English page are compared
- **THEN** every label, the toggle, the state messages and the "show all" link have a translation in both
