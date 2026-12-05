# threat-landscape-page Specification

## Purpose

Visitors of onelitefeather.net can see, in both languages, what the honeypot measured: how much automated traffic reached a Minecraft server address, from where, what it did and how this changed over time. The page is honest about what the figures are and what they are not.

## ADDED Requirements

### Requirement: The page exists in both languages at one path

THE website SHALL serve the threat landscape page at `/de/threat-landscape` and `/en/threat-landscape`. The page title SHALL be "Bedrohungslage" in German and "Threat landscape" in English, and the page SHALL contain exactly one top-level heading with that title.

#### Scenario: German page

- **WHEN** `/de/threat-landscape` is opened
- **THEN** the page responds with status 200
- **AND** its one top-level heading is "Bedrohungslage"

#### Scenario: English page

- **WHEN** `/en/threat-landscape` is opened
- **THEN** the page responds with status 200
- **AND** its one top-level heading is "Threat landscape"

### Requirement: The page explains the honeypot and its limits before the numbers

THE page SHALL explain, before the figures, in plain language: what a honeypot is, that the server it describes is a Minecraft server that only observes connections, that it records connection details and commands but no passwords, and that the figures describe only what one server address receives, not the whole internet.

#### Scenario: Limits are stated

- **WHEN** the page is read from top to bottom
- **THEN** the statement that the figures describe one address appears before the first figure

#### Scenario: No password is claimed to be collected

- **WHEN** the explanation is read
- **THEN** it states that passwords are not recorded

### Requirement: Totals are shown for the selected range

THE page SHALL offer the ranges 24 hours, 7 days and 30 days, with 7 days selected by default. For the selected range the page SHALL show the totals handshakes, status pings, login attempts, commands, chat messages, payloads and unique sources, using the values the statistics API returns.

#### Scenario: Default range

- **WHEN** the page is opened without a range
- **THEN** the seven-day range is selected and its totals are shown

#### Scenario: Thirty-day range

- **WHEN** the 30-day range is selected
- **THEN** the unique-sources total is replaced by a note that it is not available for this range
- **AND** the other totals are shown

### Requirement: A time series shows status pings and login attempts

THE page SHALL show status pings and login attempts over the selected range as a time series, using the resolution the API returns for that range and labelled with the time zone used.

#### Scenario: Series for seven days

- **WHEN** the seven-day range is shown
- **THEN** the chart has one point for each six-hour step the API returned

### Requirement: Top lists are short and carry no individual data

THE page SHALL show the top countries, client brands, commands, protocol versions and payload kinds as lists of at most ten entries, each with its count. The page SHALL label the catch-all entries as "other". THE page SHALL NOT show any IP address, username, chat text or other value identifying a single visitor.

#### Scenario: Top countries

- **WHEN** the API returns twelve countries
- **THEN** the page lists ten of them in descending order of count

#### Scenario: Catch-all command

- **WHEN** the API returns the command `other`
- **THEN** the page labels it "other" and does not invent a command name for it

### Requirement: Country data is credited to DB-IP

THE page SHALL credit DB-IP for the country data, with a link to DB-IP, wherever country figures are shown.

#### Scenario: Country list with credit

- **WHEN** the top countries are shown
- **THEN** a credit line naming DB-IP and linking to it appears on the same page

### Requirement: The figures state their age

THE page SHALL show the time at which the figures were generated, taken from the API, in the reader's time zone, labelled as the time the figures are from.

#### Scenario: Figures from the cache

- **GIVEN** the API serves a result generated two hours ago
- **WHEN** the page is shown
- **THEN** the page states the generation time of that result

### Requirement: Unavailable statistics are reported, not replaced by zeros

IF the statistics API does not answer within a short time limit or answers with an error, THEN THE page SHALL state in plain words that the figures are currently unavailable, SHALL still show the explanation, and SHALL NOT show zero values as if they were measured.

#### Scenario: API unavailable

- **GIVEN** the statistics API answers 503
- **WHEN** the page is opened
- **THEN** the page states that the figures are currently unavailable
- **AND** no total or list shows the value zero in place of a measurement

#### Scenario: API slow

- **GIVEN** the statistics API does not answer within the time limit
- **WHEN** the page is opened
- **THEN** the page renders with the unavailable state
- **AND** the rest of the website is not delayed

### Requirement: The page is indexable like the other content pages

THE page SHALL be indexable, SHALL appear in the sitemap in both languages with the alternate link to the other language, and SHALL carry a meta description and a social image in the same way as the other content pages.

#### Scenario: Sitemap entry

- **WHEN** the sitemap is read
- **THEN** it contains `/de/threat-landscape` and `/en/threat-landscape`, each linked to the other as alternate

#### Scenario: Meta description

- **WHEN** the page source is read
- **THEN** it contains a meta description in the page language

### Requirement: The page is cached at the edge like the other content pages

THE page SHALL be cached at the edge under the same freshness rule as other content pages, so that the statistics are not fetched again for each visitor and the figures a visitor sees are at most about one hour older than the latest API result.

#### Scenario: Repeated visits

- **WHEN** the page is requested twice within the freshness window
- **THEN** the second response is served from the edge cache
- **AND** the statistics API is not queried for the second request

### Requirement: The page makes no promise beyond the data

THE page SHALL NOT state or imply that the honeypot's figures are a complete count of attacks, a ranking of threats, or a judgement of any country or client brand.

#### Scenario: Wording check

- **WHEN** the explanation and the figure captions are read
- **THEN** they describe counts of recorded events and make no claim about the whole internet or about the intent of any client
