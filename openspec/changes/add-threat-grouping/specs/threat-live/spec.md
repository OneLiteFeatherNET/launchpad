# threat-live Specification

## Purpose

The overview feed and the bot list update as new bots arrive, through a live stream, and fall back to polling when the stream is not available.

## ADDED Requirements

### Requirement: The feed and the list subscribe to the live stream while visible

WHILE the page is visible, THE overview feed and the bot list SHALL subscribe to `GET /v1/activity/stream` and SHALL apply each `bot` event to their rows. WHILE the page is hidden, the subscription SHALL be closed.

#### Scenario: Visible

- **GIVEN** the overview is visible
- **WHEN** the stream is open
- **THEN** a `bot` event updates the matching row

#### Scenario: Hidden

- **WHEN** the tab becomes hidden
- **THEN** the stream is closed
- **AND** when the tab is visible again, the stream reopens

### Requirement: Incoming rows respect the active filters and keep the list shape

A `bot` event SHALL be merged by address. An existing row SHALL be replaced. A new address SHALL be inserted at the top only if it matches the active query and filters, and the list SHALL NOT grow beyond its page size.

#### Scenario: Filtered out

- **GIVEN** the stage filter is `payload`
- **WHEN** a `bot` event with stage `ping` arrives for an address not in the list
- **THEN** the list does not change

#### Scenario: Existing address

- **GIVEN** the address is in the list
- **WHEN** a `bot` event arrives for it
- **THEN** its row is replaced and no second row appears

### Requirement: A live indicator shows the stream state

THE page SHALL show a "Live" indicator while the stream is connected, and SHALL NOT show it while the page uses polling.

#### Scenario: Connected

- **WHEN** the stream is connected
- **THEN** the "Live" indicator is shown

#### Scenario: Fallback

- **WHEN** the stream has failed
- **THEN** the indicator is not shown
- **AND** the page states that updates are polled

### Requirement: Polling is the fallback when the stream is not available

IF the stream fails or the browser has no `EventSource`, THEN the feed and the list SHALL use the polling of the threat landscape page, and SHALL keep the rows already shown.

#### Scenario: No EventSource

- **GIVEN** the browser has no `EventSource`
- **WHEN** the feed is shown
- **THEN** it polls every 60 seconds while visible

#### Scenario: Stream error

- **WHEN** the stream reports an error
- **THEN** the rows stay on the page
- **AND** the polling fallback starts

### Requirement: The stream carries no data into cached HTML

THE stream SHALL be opened in the browser after mount. No stream event, address or bot text SHALL appear in the HTML of any page.

#### Scenario: Cached shell

- **WHEN** the HTML of the overview is read
- **THEN** it contains no bot data and no stream URL with a filter
