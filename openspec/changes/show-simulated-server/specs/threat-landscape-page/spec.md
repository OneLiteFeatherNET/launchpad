# threat-landscape-page Specification (delta)

Delta against the `threat-landscape-page` capability of `add-threat-landscape-page`. The requirements below are new; none replaces an existing one.

## ADDED Requirements

### Requirement: The stats document carries an optional simulation

THE stats parser SHALL accept a top-level `simulation` key that is absent, `null`, or an object with exactly the four keys of the contract. THE parser SHALL reject the whole stats document when the object is malformed, as the scenarios below state.

#### Scenario: Absent key

- **WHEN** a stats document has no `simulation` key
- **THEN** the document is accepted and its simulation is `null`

#### Scenario: Null simulation

- **WHEN** the stats document has `"simulation": null`
- **THEN** the document is accepted and its simulation is `null`

#### Scenario: Complete simulation

- **WHEN** the stats document has `playersNow` 47, `playersPeak` 98, two `points` and six `interactions` in the fixed order
- **THEN** the document is accepted with those values

#### Scenario: Unknown interaction kind

- **WHEN** an `interactions` entry has a key outside the six named keys
- **THEN** the whole stats document is rejected

#### Scenario: Missing interaction kind

- **WHEN** `interactions` has five entries
- **THEN** the whole stats document is rejected

#### Scenario: Unknown key inside the simulation

- **WHEN** the `simulation` object has a key that is not one of the four named keys
- **THEN** the whole stats document is rejected

#### Scenario: Count that is not a non-negative integer

- **WHEN** `playersPeak` or an interaction count is a string or a negative number
- **THEN** the whole stats document is rejected

#### Scenario: Current count that is neither a count nor null

- **WHEN** `playersNow` is a string
- **THEN** the whole stats document is rejected

#### Scenario: Point without a player count

- **WHEN** a `points` entry has `players` set to `null`
- **THEN** the document is accepted and that point is a gap

#### Scenario: Point with a text player count

- **WHEN** a `points` entry has `players` set to a string
- **THEN** the whole stats document is rejected

#### Scenario: Too many points

- **WHEN** `points` has more than 1000 entries
- **THEN** the whole stats document is rejected

#### Scenario: Unknown top-level key still rejected

- **WHEN** the stats document has a top-level key that is neither a contract key nor an optional Strix key
- **THEN** the whole stats document is rejected

### Requirement: The overview shows the simulated server when it is reported

WHEN the stats document carries a simulation, THE overview SHALL show a section titled "Simulated server" in English and "Simulierter Server" in German, between the totals and the time series. The section SHALL show two tiles through the existing totals tile component: the simulated players now (`playersNow`) and the peak in the selected range (`playersPeak`). It SHALL show a curve of `points` over the selected range and the six interaction counts as a text list with plain-language labels.

#### Scenario: Section shown

- **WHEN** the overview is loaded and the stats document carries a simulation
- **THEN** the section with its two tiles, the curve and the six counts is rendered

#### Scenario: Position

- **WHEN** the overview's sections are read in document order
- **THEN** the simulated server section comes after the totals and before the time series

#### Scenario: Range follows the selector

- **WHEN** the visitor selects another range
- **THEN** the section shows the simulation of the new range from the same request

### Requirement: The simulated server section is hidden when nothing is reported

WHEN the stats document has no simulation (absent or `null`), THE overview SHALL NOT render the section: no heading, no tiles, no curve, no caption and no empty placeholder. The rest of the overview SHALL render as before.

#### Scenario: Simulation off

- **WHEN** the stats document has `simulation` set to `null`
- **THEN** the overview has no element with the section's title and no curve

#### Scenario: Stats unavailable

- **WHEN** the stats request has failed or is loading
- **THEN** the section is not rendered, and the overview's existing status message is shown

### Requirement: A missing current player count is not a zero

WHEN `playersNow` is `null` while the simulation object is present, THE tile for the players now SHALL show a dash and the text "no current value" (de: "kein aktueller Wert") and SHALL NOT show `0`. `playersPeak` of `0` SHALL show `0`.

#### Scenario: No sample in the last five minutes

- **WHEN** `playersNow` is `null` and `playersPeak` is 98
- **THEN** the players-now tile shows a dash and "no current value", and the peak tile shows 98

#### Scenario: A genuine zero

- **WHEN** `playersNow` is 0
- **THEN** the players-now tile shows 0

### Requirement: A step without a sample is a gap in the curve

WHEN a point of `points` has `players` set to `null`, THE curve SHALL leave a gap at that step: the line SHALL NOT drop to zero there and SHALL NOT connect across the gap. THE visually hidden table SHALL show the step with "no sample" (de: "keine Messung") and no number.

#### Scenario: Gap in the middle of the curve

- **WHEN** the points are 52, null, 60
- **THEN** the curve has two separate segments, one ending at the first point and one starting at the third, and no point at zero

#### Scenario: Gap row in the table

- **WHEN** a point has `players` `null`
- **THEN** its table row shows the time and "no sample" and no number

### Requirement: The current count is labelled with its age

THE section SHALL label `playersNow` as the state at the document's `generatedAt` time, with the age in whole minutes relative to `generatedAt`: "as of 4 min ago" in English and "Stand: vor 4 Min." in German. THE section SHALL NOT use the words "live" or "Live" for any simulation figure, because the value can be up to about ten minutes old.

#### Scenario: Age label

- **WHEN** `generatedAt` is 12 minutes before the time the page renders and `playersNow` is 47
- **THEN** the tile shows 47 with the label "as of 12 min ago" (de: "Stand: vor 12 Min.")

#### Scenario: Fresh value

- **WHEN** `generatedAt` is less than one minute before the page renders
- **THEN** the label reads "as of less than a minute ago" (de: "Stand: gerade eben")

#### Scenario: No live wording

- **WHEN** the section's rendered text is read in either language
- **THEN** it contains no "live" or "Live" word

### Requirement: The curve and the counts have a text alternative

THE curve SHALL be an inline SVG with an accessible name, and its values SHALL also sit in a visually hidden table with one row per point (time and players). THE interaction counts SHALL be shown as text with their numbers, not as colour or shape alone.

#### Scenario: Curve has a text alternative

- **WHEN** the section is rendered with two points
- **THEN** the SVG has an accessible name and a table with two rows holds the same values

#### Scenario: Empty curve

- **WHEN** `points` is an empty list
- **THEN** no curve is drawn, the table is empty, and the section shows its caption and tiles

### Requirement: The section explains the players without naming them

THE section SHALL carry one caption sentence that says the players are generated and are not real people. THE section, its tiles, its labels and the FAQ SHALL NOT show any generated player name, address or session id.

#### Scenario: Caption

- **WHEN** the section is rendered in either language
- **THEN** its caption states that the players are generated and are not real people

#### Scenario: No names

- **WHEN** the section's rendered text is read
- **THEN** it consists only of the section's labels, its caption and the numbers from the stats document, and no text from any other source
