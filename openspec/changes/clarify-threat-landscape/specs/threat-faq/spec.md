# threat-faq Specification (delta)

Delta against the `threat-faq` requirements of `add-threat-grouping`.

## ADDED Requirements

### Requirement: The FAQ is the last section of the overview

THE FAQ SHALL be rendered as the last section of the overview, with each question collapsed by default, as specified in the threat-landscape-page capability. The FAQ text is the same in German and English as the eleven entries of `layers/threats/utils/faq.ts` plus the login identity entry.

#### Scenario: Twelve entries

- **WHEN** the FAQ list is read
- **THEN** it has twelve entries, and each has a question and an answer in both languages

#### Scenario: Existing entries keep their content

- **WHEN** the eleven existing entries are compared with the previous version
- **THEN** their question and answer text is unchanged

## REMOVED Requirements

### Requirement: The FAQ carries schema.org FAQPage data with the same text

**Reason:** Google retired FAQ rich results in May 2026. A `FAQPage` node only adds a second page node beside the `WebPage`, and `tests/seo/retired-rich-results.spec.ts` on `main` rejects the literal in every source file. The visible `details` markup is the whole FAQ.

**Migration:** `add-threat-grouping` removes its JSON-LD tasks (10.2 and the JSON-LD part of 10.3) and keeps the visible disclosures. No structured data for the FAQ is emitted anywhere.
