# threat-faq Specification

## Purpose

The overview answers the questions visitors ask about the honeypot as separate, expandable questions in German and English, and states the same answers as structured data for search engines.

## ADDED Requirements

### Requirement: The overview explains the honeypot as questions and answers

THE overview SHALL present its explanation as question and answer pairs. Each answer SHALL be inside a native disclosure element with the question as its summary, so that it is operable by keyboard without script.

#### Scenario: Disclosure without script

- **WHEN** the overview is read with scripts disabled
- **THEN** every question is visible and each answer is inside a `details` element

#### Scenario: Keyboard

- **WHEN** a summary has focus and Enter or Space is pressed
- **THEN** its answer opens or closes

### Requirement: The FAQ covers the questions visitors ask

THE FAQ SHALL answer, in German and English: what a honeypot is; what a row means; why an address is listed and whether that is an accusation; whether passwords are stored; where country and AS data come from, with the DB-IP credit; how long data is kept; how an address is removed; what the stages `ping`, `login`, `chat_or_command` and `payload` mean; and what the Minecraft version means.

#### Scenario: Coverage

- **WHEN** the FAQ is read in either language
- **THEN** each listed question has an answer in that language

#### Scenario: Passwords

- **WHEN** the answer on passwords is read
- **THEN** it states that passwords are not stored

#### Scenario: Accusation

- **WHEN** the answer on why an address is listed is read
- **THEN** it states that a listed address is a source of scans and not an accusation against its owner

### Requirement: The FAQ carries schema.org FAQPage data with the same text

THE overview SHALL emit one schema.org `FAQPage` node whose questions and answers are the visible FAQ text. The node SHALL contain no bot data, no address, no figure and no network name, and SHALL NOT be a second WebPage.

#### Scenario: Same questions

- **WHEN** the structured data and the visible FAQ are compared
- **THEN** the number of questions and their text are identical

#### Scenario: No bot data

- **WHEN** the structured data is read
- **THEN** it contains no source address and no figure from the statistics API

### Requirement: Removal and retention answers match the privacy notice

THE FAQ answers on retention (365 days) and on removal SHALL match the honeypot section of the privacy notice, and the removal answer SHALL give the contact address of the imprint.

#### Scenario: Retention

- **WHEN** the retention answer is read
- **THEN** it states 365 days, as the privacy notice does

#### Scenario: Removal

- **WHEN** the removal answer is read
- **THEN** it names the contact address of the imprint
