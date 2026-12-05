# threat-search Specification

## Purpose

Visitors filter the bots with one query field that understands `key:value` tokens and free text, see the parsed tokens as removable chips, and add filters by clicking values in facets and rows. Protocol numbers appear with their Minecraft release names.

## ADDED Requirements

### Requirement: One query field parses tokens and free text

THE bot list and the overview feed SHALL offer one query field. Tokens of the form `key:value` SHALL map to the API parameters `country`, `asn`, `stage`, `protocol`, `brand`, `username` and `server`, and `version:` SHALL resolve to a protocol number. Text that is not a token SHALL be sent as `q`.

#### Scenario: Mixed query

- **WHEN** the query `country:NL asn:33915 stage:payload 83.82.` is entered
- **THEN** the request carries `country=NL`, `asn=33915`, `stage=payload` and `q=83.82.`

#### Scenario: Version token

- **WHEN** the query `version:1.8` is entered
- **THEN** the request carries `protocol=47`

#### Scenario: Quoted value

- **WHEN** the query `server:"a b"` is entered
- **THEN** the request carries `server=a b`

### Requirement: Invalid or ambiguous tokens are shown and not sent

IF a token has an unknown key, a malformed value, a repeated key or a version that is unknown or ambiguous, THEN the page SHALL show an inline error naming the token, and the token SHALL NOT be sent to the API.

#### Scenario: Unknown key

- **WHEN** the token `colour:red` is entered
- **THEN** an inline error names `colour`
- **AND** no request carries `colour`

#### Scenario: Unknown version

- **WHEN** the token `version:9.9` is entered
- **THEN** an inline error names the token and the request carries no protocol

### Requirement: Parsed tokens are removable chips

EACH valid token SHALL be shown as a chip. Removing a chip SHALL remove its token from the query text and from the request.

#### Scenario: Remove chip

- **GIVEN** the chip `country:NL` is shown
- **WHEN** the chip is removed
- **THEN** the query no longer contains `country:NL`
- **AND** the next request carries no `country`

### Requirement: Facets and rows add filters by click

THE overview and the bot list SHALL show facets for the top countries, networks and protocol versions, each with at most ten values from `GET /v1/groups?by=country|asn|protocol`. Clicking a facet value, a country, an AS or a stage in a row SHALL add the matching token to the query.

#### Scenario: Facet click

- **WHEN** the facet value `NL` is clicked
- **THEN** the token `country:NL` is added and a chip is shown

#### Scenario: Row click

- **WHEN** the country of a row is clicked
- **THEN** the token for that country is added

### Requirement: The query lives in the browser and is read from the URL only after mount

THE query state SHALL live in the browser. IF the query is mirrored into the URL, THEN it SHALL be read only on the client after mount, and no render SHALL depend on it.

#### Scenario: Cached HTML

- **WHEN** the HTML of the bot list is read for a URL with a query string
- **THEN** it equals the HTML for the URL without one

### Requirement: Protocol numbers show their release names

WHEREVER a protocol number is shown, THE page SHALL show the release name from the static table next to it. The value `-1` SHALL show as "unbekannt / Status-Ping ohne Version" in German and "unknown / status ping without version" in English. A number that is not in the table SHALL show as "Protokoll N" or "protocol N".

#### Scenario: Known number

- **WHEN** protocol 47 is shown
- **THEN** the page shows `47` with the release name `1.8-1.8.9`

#### Scenario: Minus one

- **WHEN** protocol -1 is shown
- **THEN** the page shows the status-ping label without a release name

#### Scenario: Unknown number

- **WHEN** protocol 999 is shown
- **THEN** the page shows "Protokoll 999" and no release name

### Requirement: The version table is maintained by hand and checked against minecraft.wiki

THE static version table SHALL state its source, the protocol version list on minecraft.wiki, and SHALL be checked against that list at implementation time. Each protocol number SHALL map to one release range, and no release name SHALL map to two numbers.

#### Scenario: Unique release names

- **WHEN** the table is tested
- **THEN** every release name appears at most once

#### Scenario: Source stated

- **WHEN** the table file is read
- **THEN** it names minecraft.wiki as its source
