# threat-faq Specification (delta)

Delta against the `threat-faq` requirements of `add-threat-grouping`, with the entries of `clarify-threat-landscape` already merged. The requirement below is new.

## ADDED Requirements

### Requirement: The FAQ explains the simulated server

THE FAQ SHALL hold one entry about the simulated server, as the last entry, with a question and an answer in German and English. The answer SHALL say that the honeypot pretends to be a busy Paper server so that bots see generated players and behave as on a real server, that the players are not real people, and that their names are generated and never shown. The entry SHALL use the native disclosure markup of the FAQ and SHALL NOT add structured data.

#### Scenario: Last entry

- **WHEN** the FAQ entries are read in order
- **THEN** the simulated server entry is the last one, and the list holds thirteen entries

#### Scenario: Both languages

- **WHEN** the entry's question and answer keys are read
- **THEN** both keys exist in the German and the English locale file

#### Scenario: No structured data

- **WHEN** the FAQ is rendered
- **THEN** no `FAQPage` structured data is emitted for it
