# threat-landscape-page Specification (delta)

Delta against the requirements of `add-threat-landscape-page` and `add-threat-grouping`. The requirement names below are the names of those changes; the MODIFIED block replaces the whole requirement, with its scenarios.

## MODIFIED Requirements

### Requirement: The page explains the honeypot and its limits before the figures

THE overview SHALL open with a lead of at most three sentences, before any figure. The lead SHALL say what the page is (a Minecraft server that only observes connections, and records what bots do), that the figures describe the traffic of one server address and not the whole internet, and that a listed address is the source of a scan and not a verdict about its owner. The lead SHALL link to the first question of the FAQ.

#### Scenario: Lead length

- **WHEN** the overview's lead is read in either language
- **THEN** it has at most three sentences

#### Scenario: Limit before the first figure

- **WHEN** the overview is read from top to bottom
- **THEN** the statement that the figures describe one address appears before the first figure

#### Scenario: No verdict about an address

- **WHEN** the lead is read
- **THEN** it states that a listed address is a source of scans, not a judgement about its owner

## ADDED Requirements

### Requirement: The figures follow the lead directly

THE overview SHALL show, after the lead, the range selector, the totals, the time series, the rankings and the live feed in that order, with no text block between two figures. The feed and the facets SHALL each have one caption line of at most one sentence. The buttons to the bot list and the groups page SHALL follow the feed.

#### Scenario: No paragraph between figures

- **WHEN** the overview is read from top to bottom
- **THEN** no paragraph longer than one sentence appears between the lead and the DB-IP credit

#### Scenario: Order

- **WHEN** the overview's sections are read in document order
- **THEN** the totals come before the time series, the time series before the rankings, and the rankings before the live feed

### Requirement: The FAQ sits at the bottom of the overview

THE FAQ SHALL be the last section of the overview, after the DB-IP credit, with every question collapsed. It SHALL keep its native disclosure markup and SHALL work with scripts disabled.

#### Scenario: Last section

- **WHEN** the overview's sections are read in document order
- **THEN** the FAQ comes after every figure, after the links and after the DB-IP credit

#### Scenario: Collapsed by default

- **WHEN** the overview is first shown
- **THEN** every FAQ answer is closed

### Requirement: The live feed shows the login names of each address

EACH row of the live feed SHALL show the usernames the address logged in with, under the label "Logins as" (de: "Login als"), through `BotText`. An empty username SHALL show the marker of the login identity requirement; a row with no usernames SHALL show the usual "none" text.

#### Scenario: Names shown

- **GIVEN** an address whose usernames are `admin` and `root`
- **WHEN** the feed is shown
- **THEN** the row shows `admin` and `root` under "Logins as"

#### Scenario: No names

- **GIVEN** an address with no usernames
- **WHEN** the feed is shown
- **THEN** the row shows the "none" text under "Logins as"

### Requirement: Feed and bot list show the same login names

THE bot list rows SHALL show the usernames of the address under the same label and with the same marker as the feed rows.

#### Scenario: Same label

- **WHEN** the bot list and the feed show the same address
- **THEN** both show its usernames under the same label
