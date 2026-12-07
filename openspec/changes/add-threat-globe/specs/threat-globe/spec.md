# threat-globe Specification

## Purpose

The overview of the threat landscape page opens with a globe that shows where the honeypot's bots were seen: live arcs for new sessions and fading arcs for the last 24 hours, all flying to the honeypot in Helsinki. The globe shows rounded locations only, never an address, works without motion or a canvas, and states the same facts as text.

## ADDED Requirements

### Requirement: The globe sits at the top of the overview

THE overview SHALL show a globe section directly after the lead and before the range selector and the totals. The section SHALL have a heading, one caption line of at most one sentence that says the locations are approximate, the globe, the text summary and the DB-IP credit, in that order.

#### Scenario: Position

- **WHEN** the overview's sections are read in document order
- **THEN** the globe section comes after the lead and before the range selector

#### Scenario: Caption

- **WHEN** the globe section is read
- **THEN** its caption states that the locations are approximate

### Requirement: The globe draws each source as an arc to the honeypot

THE globe SHALL draw one great-circle arc from each source location to the honeypot target, a fixed point at about 60.17 N, 24.94 E (Helsinki), on the visible hemisphere only. The globe SHALL be an orthographic projection drawn on a 2D canvas. The target SHALL be a constant defined in the page and passed to the globe; it SHALL NOT be read from the API. The weight of an arc SHALL be the number of bots at that location.

#### Scenario: Fixed target

- **WHEN** the globe receives its target
- **THEN** the target is the constant of the page, at about 60.17 N and 24.94 E, and no API response changes it

#### Scenario: Weight

- **WHEN** a location has five bots
- **THEN** its arc is drawn heavier than the arc of a location with one bot

### Requirement: The globe shows at most 200 arcs

THE globe SHALL show at most 200 arcs at a time. WHEN more arcs are due, THE globe SHALL keep the 200 with the most bots and drop the rest.

#### Scenario: Cap

- **WHEN** more than 200 arcs are due
- **THEN** the globe draws the 200 with the most bots and drops the rest

### Requirement: Live arcs show new sessions for one minute

THE globe SHALL draw a live arc for each `bot` event of the activity stream that carries coordinates. A live arc SHALL stay for one minute and then be removed. The globe SHALL use the page's existing stream connection and SHALL NOT open a second one.

#### Scenario: Live arc expires

- **WHEN** a live arc has been on the globe for one minute
- **THEN** it is removed

#### Scenario: Repeated event

- **WHEN** the stream sends the same bot row again with the same last seen time
- **THEN** no new live arc is drawn

### Requirement: The 24-hour arcs fade with age

THE globe SHALL draw one arc for each point of `GET /v1/map?range=24h`. Its opacity SHALL fall with the age of the point's last seen time, from full opacity to a floor of 0.15 at 24 hours. A point older than 24 hours SHALL draw no arc. The map SHALL be requested after mount and refreshed every five minutes while the page is visible.

#### Scenario: Fading point

- **WHEN** a point was last seen twelve hours ago
- **THEN** its arc is drawn at about half the opacity of an arc seen now, and not below the floor of 0.15

#### Scenario: Point older than a day

- **WHEN** a point was last seen 25 hours ago
- **THEN** it draws no arc

### Requirement: The globe loads when its section becomes visible

THE globe code SHALL be a client-only component loaded in its own chunk. The chunk SHALL be requested when the section first intersects the viewport, with a margin of 200 pixels, or after mount when the browser has no intersection observer. The server-rendered HTML and the initial JavaScript of the overview SHALL NOT contain the globe library.

#### Scenario: Not in the first load

- **WHEN** the overview's initial JavaScript is inspected
- **THEN** the globe library is not part of it

#### Scenario: Loaded on approach

- **WHEN** the section comes within 200 pixels of the viewport
- **THEN** the globe chunk is requested, once

### Requirement: The globe states when there is nothing to show

WHEN the map has no points, or the map endpoint answers 404, THE globe SHALL show the target and a sentence that no source locations were seen in the last 24 hours yet. THE globe SHALL show no error for these cases. WHEN the map cannot be read for any other reason, THE globe SHALL show an unavailable state with a retry control, and the rest of the overview SHALL be unaffected.

#### Scenario: No points yet

- **WHEN** the map document has no points
- **THEN** the globe shows the target and the empty sentence, and no error

#### Scenario: Endpoint not yet deployed

- **WHEN** the map endpoint answers 404
- **THEN** the globe shows the empty sentence, not an error

#### Scenario: Outage

- **WHEN** the map request fails with a server error
- **THEN** the globe shows the unavailable state with a retry control, and the figures below still load

### Requirement: Without a canvas the globe becomes a list

WHEN the browser cannot create a 2D canvas context, or JavaScript has not run, THE globe section SHALL show no canvas and a list of the top source countries from the stats API, with their counts, and a sentence that the globe needs a canvas. The heading, the caption, the fallback sentence and the fixed words of the text summary SHALL be in the server-rendered HTML; the countries and the numbers SHALL be filled in the browser after mount, because the cached HTML carries no figure.

#### Scenario: No canvas

- **WHEN** the canvas probe fails
- **THEN** no canvas is shown and the top countries are listed in order of count

#### Scenario: No JavaScript

- **WHEN** the page is read without JavaScript
- **THEN** the heading, the caption and the sentence about the canvas are readable, and no figure is shown

### Requirement: Reduced motion removes the movement

WHEN the visitor prefers reduced motion, THE globe SHALL NOT rotate automatically, SHALL NOT animate arcs, and SHALL draw each arc at its final opacity. A change of the arc set SHALL be a plain update.

#### Scenario: Reduced motion

- **WHEN** `prefers-reduced-motion: reduce` applies
- **THEN** the globe has no auto-rotation and no arc animation

### Requirement: The globe has a text alternative

THE section SHALL contain a text summary that is present in every state: the number of source locations seen in the last 24 hours, the number of live arcs, and the three countries with the most bots. The canvas SHALL be hidden from assistive technology, because the summary carries the same facts. The section SHALL NOT use a live region for the summary.

#### Scenario: Summary present

- **WHEN** the section is read by a screen reader with the globe rendered
- **THEN** the summary is read, and the canvas is not announced

#### Scenario: Summary in the empty state

- **WHEN** the globe shows the empty sentence
- **THEN** the summary still states the number of locations, which is zero

### Requirement: The globe uses the theme tokens in both colour schemes

THE globe SHALL take its colours from the existing theme tokens of the page, read from the computed style, and SHALL update them when the colour scheme changes between light and dark. The globe code SHALL NOT contain colour literals.

#### Scenario: Scheme change

- **WHEN** the visitor's colour scheme changes while the globe is shown
- **THEN** the globe's colours are read again from the tokens

### Requirement: The globe shows no address and no tooltip

THE globe SHALL show only rounded coordinates. No IP address SHALL be drawn, stored in an arc or point of the globe, rendered in the section's text or attributes, or shown in a tooltip. THE globe SHALL have no tooltips.

#### Scenario: No address in the section

- **WHEN** the section is rendered from data that contains addresses
- **THEN** no address string appears in its text or attributes

### Requirement: The globe credits DB-IP next to it

THE section SHALL show the DB-IP credit (CC BY 4.0) directly under the globe, through the existing credit component.

#### Scenario: Credit

- **WHEN** the globe section is read
- **THEN** the DB-IP credit follows the globe and the summary
