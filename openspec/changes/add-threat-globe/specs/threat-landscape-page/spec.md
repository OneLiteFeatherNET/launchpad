# threat-landscape-page Specification (delta)

Delta against `clarify-threat-landscape`, which modifies `add-threat-landscape-page`. The requirement below is the one of `clarify-threat-landscape`, with the globe added as the first figure. The MODIFIED block replaces the whole requirement, with its scenarios.

## MODIFIED Requirements

### Requirement: The figures follow the lead directly

THE overview SHALL show, after the lead, the globe section, the range selector, the totals, the time series, the rankings and the live feed in that order, with no text block between two figures. The feed and the facets SHALL each have one caption line of at most one sentence. The buttons to the bot list and the groups page SHALL follow the feed.

#### Scenario: No paragraph between figures

- **WHEN** the overview is read from top to bottom
- **THEN** no paragraph longer than one sentence appears between the lead and the DB-IP credit

#### Scenario: Order

- **WHEN** the overview's sections are read in document order
- **THEN** the globe comes before the range selector, the totals come before the time series, the time series before the rankings, and the rankings before the live feed

#### Scenario: Globe after the lead

- **WHEN** the lead and the globe section are read in document order
- **THEN** the globe section follows the lead directly, with no other figure between them
