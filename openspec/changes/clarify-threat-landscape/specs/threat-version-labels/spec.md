# threat-version-labels Specification

## Purpose

A protocol number the page shows always says what it is, including when the page does not know its release name.

## ADDED Requirements

### Requirement: An unknown protocol number is labelled as unknown

WHEN a protocol number is shown and the version table has no entry for it, THE page SHALL show "Protokoll <n> (unbekannt)" in German and "protocol <n> (unknown)" in English. The number SHALL NOT be hidden or replaced by an empty value.

#### Scenario: Unknown number in German

- **GIVEN** a protocol number 999 that the table does not hold
- **WHEN** the number is shown in German
- **THEN** the text is "Protokoll 999 (unbekannt)"

#### Scenario: Unknown number in English

- **GIVEN** a protocol number 999 that the table does not hold
- **WHEN** the number is shown in English
- **THEN** the text is "protocol 999 (unknown)"

### Requirement: Every place that shows a protocol number uses the same label

THE overview's protocol ranking, the bot detail's session version and the protocol facet rows SHALL show a protocol number through the same label function, so a known number, an unknown number and the status ping (`-1`) are labelled the same way everywhere.

#### Scenario: Same text in each place

- **GIVEN** protocol number 999
- **WHEN** it appears in the ranking, in a session and in a facet
- **THEN** the three places show the same text

#### Scenario: Known number unchanged

- **GIVEN** protocol number 47
- **WHEN** it is shown
- **THEN** the text is the release range with the number in parentheses, as before this change

### Requirement: The query does not accept an unknown release name

THE query `version:` token SHALL still reject a release name the table does not hold, with an error; this change does not change that rule. A display label is never accepted as a query value.

#### Scenario: Unknown release

- **WHEN** the query `version:9.9` is entered
- **THEN** the token is rejected with an error and no request carries it
