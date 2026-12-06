# threat-coordinates Specification

## Purpose

The threat landscape page reads approximate source locations from Strix. The bot rows, the bot detail and the activity items may carry them, and the map endpoint lists the locations of the last 24 hours. The page accepts these fields before Strix sends them, keeps rejecting unknown fields, and never shows an address with a location.

## ADDED Requirements

### Requirement: Bot rows, bot details and activity items accept optional coordinates

THE bot rows of the bot list, the bot detail and the activity items SHALL accept `lat` and `lon` as optional keys. Each SHALL be a finite number, `lat` from -90 to 90 and `lon` from -180 to 180, or `null`. A row that carries only one of the two as a number SHALL be rejected. A row without either key SHALL be accepted, and the row SHALL show no arc.

#### Scenario: Absent coordinates

- **WHEN** a bot row carries no `lat` and no `lon`
- **THEN** the row is accepted and has no location

#### Scenario: Null coordinates

- **WHEN** a bot row carries `lat` and `lon` as `null`
- **THEN** the row is accepted and has no location

#### Scenario: Coordinates present

- **WHEN** a bot row carries `lat` 52.5 and `lon` 13.4
- **THEN** the row is accepted with that location

#### Scenario: One coordinate only

- **WHEN** a bot row carries `lat` as a number and `lon` as `null`
- **THEN** the row is rejected

#### Scenario: Out of range

- **WHEN** a bot row carries `lat` 91
- **THEN** the row is rejected

### Requirement: Unknown fields are still rejected

Every parser of the bot rows, the bot detail and the activity items SHALL keep rejecting a key that is neither a required nor an optional key of its contract. The optional coordinate keys SHALL be the only addition.

#### Scenario: Unknown key

- **WHEN** a bot row carries a key that the contract does not list, such as `ip` in a location field
- **THEN** the row is rejected

### Requirement: The map document has exactly the contract keys

THE parser of `GET /v1/map?range=24h` SHALL accept exactly the keys `generatedAt`, `range` and `points`, with `range` equal to `24h`. Each point SHALL have exactly the keys `lat`, `lon`, `bots`, `sessions` and `lastSeen`. A document SHALL hold at most 500 points.

#### Scenario: Valid document

- **WHEN** a document with `range` `24h` and two valid points is parsed
- **THEN** the document is accepted with both points

#### Scenario: Unknown top-level key

- **WHEN** the document carries a key outside `generatedAt`, `range` and `points`
- **THEN** the document is rejected

#### Scenario: Other range

- **WHEN** the document's `range` is `7d`
- **THEN** the document is rejected

#### Scenario: Too many points

- **WHEN** the document holds more than 500 points
- **THEN** the document is rejected

### Requirement: One malformed point rejects the whole map

A point with a `null` coordinate, a coordinate outside its range, a key outside the list, or an address field SHALL cause the whole document to be rejected. The page SHALL NOT draw the valid points of a rejected document.

#### Scenario: Null point

- **WHEN** a point carries `lat` as `null`
- **THEN** the whole document is rejected

#### Scenario: Address field

- **WHEN** a point carries an `ip` key
- **THEN** the whole document is rejected

#### Scenario: Empty map

- **WHEN** the document carries an empty `points` list
- **THEN** the document is accepted and the globe shows the empty state

### Requirement: The page works before Strix sends coordinates

THE overview SHALL render and behave as before this change while no bot row carries coordinates and the map endpoint answers `404`. The coordinate keys SHALL be accepted before their Strix deployment, so that the launchpad release can precede it.

#### Scenario: Before the Strix deployment

- **WHEN** the overview is loaded against a Strix that sends no coordinates
- **THEN** the feed, the list and the figures render without error, and the globe shows the empty state
