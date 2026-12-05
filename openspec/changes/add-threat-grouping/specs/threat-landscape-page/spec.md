# threat-landscape-page Specification (delta)

Delta against the requirements that `add-threat-landscape-page` introduces. The requirement names below are the names of that change; the MODIFIED blocks replace the whole requirement, with its scenarios.

## MODIFIED Requirements

### Requirement: The live feed shows the newest addresses and refreshes while visible

THE overview SHALL show the newest source addresses, one row per address, read from the bot list ordered by last seen, and SHALL refresh them every 60 seconds while the page is visible.

THE feed SHALL offer a search over address and username, a stage filter and a country filter. These controls SHALL use the same parameters as the bot list (`q`, `stage`, `country`) and the same validation.

#### Scenario: One row per address

- **GIVEN** one address has ten sessions in the last hour
- **WHEN** the feed is shown
- **THEN** that address appears in exactly one row
- **AND** the row shows the address as a link to the bot's detail page, the country, the AS organisation, the number of sessions, the furthest stage reached and the last-seen time relative to now

#### Scenario: Row count

- **WHEN** the feed is shown
- **THEN** it requests ten rows from the bot list, ordered by last seen, newest first
- **AND** it shows no pagination control

#### Scenario: Filters apply to the feed

- **GIVEN** the stage filter is set to a stage
- **WHEN** the feed refreshes
- **THEN** the request carries the stage filter
- **AND** only addresses whose furthest stage matches are shown

#### Scenario: Link to the full list

- **WHEN** the feed is shown
- **THEN** a button below the feed links to the full bot list

#### Scenario: Empty feed

- **GIVEN** no address matches the feed's filters
- **WHEN** the feed is shown
- **THEN** the empty state of the bot list is shown

#### Scenario: Refresh while visible

- **GIVEN** the overview is visible
- **WHEN** 60 seconds have passed since the last refresh
- **THEN** the feed requests its rows once

#### Scenario: Paused while hidden

- **GIVEN** the page is hidden
- **WHEN** 60 seconds pass
- **THEN** the feed sends no request
- **AND** when the page becomes visible again, the feed requests its rows once immediately

#### Scenario: Failed refresh keeps the rows

- **GIVEN** the feed shows rows from a successful refresh
- **WHEN** the next refresh fails
- **THEN** the rows stay on the page
- **AND** the page states the time of the last successful refresh

### Requirement: The bot list shows one row per source address

THE bot list SHALL show one row per source address in a table with the columns IP, country, AS organisation, sessions, furthest stage and last seen. Each address SHALL link to its detail page.

IF the viewport is 360 pixels wide or narrower, THEN the bot list SHALL show each bot as one compact row of two lines, the address and the last-seen time on the first line and the country, AS organisation, sessions and furthest stage on the second line, and the page SHALL NOT scroll horizontally.

THE usernames and the client brand SHALL NOT be columns of the list; they remain on the bot detail page, and the search still matches usernames.

#### Scenario: Wide table

- **GIVEN** the viewport is wider than 360 pixels
- **WHEN** the bot list is shown
- **THEN** the rows are a table whose header cells are the six columns
- **AND** each address links to its detail page

#### Scenario: Narrow rows

- **GIVEN** the viewport is 360 pixels wide
- **WHEN** the bot list is shown
- **THEN** each bot is one two-line row
- **AND** the page has no horizontal scroll

#### Scenario: Missing AS or country

- **GIVEN** the API returns no AS organisation for a bot
- **WHEN** the row is shown
- **THEN** the cell shows the "not available" label and no value

### Requirement: The bot list filters, sorts and pages its rows

THE bot list SHALL offer filters for stage, country and an AS number (`asn`), and a search over address and username. The AS filter is optional: it is set only when a visitor arrives from a group, and it is removable with a control that shows all networks.

THE bot list SHALL offer sorting by last seen, first seen and number of sessions. Each of these three column headers SHALL be a button that sets the sort; the header of the active column SHALL carry `aria-sort` with `ascending` or `descending`, and the other two SHALL carry `none`. The default sort is last seen, newest first.

THE bot list SHALL show 50 rows per page and SHALL append the next page with "load more" using the cursor the API returns.

#### Scenario: Default order

- **WHEN** the bot list is opened
- **THEN** the rows are sorted by last seen, newest first
- **AND** the last-seen header carries `aria-sort="descending"`

#### Scenario: Sort by header

- **WHEN** the sessions header is activated
- **THEN** the rows are sorted by number of sessions, highest first
- **AND** the sessions header carries `aria-sort="descending"` and the other two headers carry `aria-sort="none"`
- **AND** activating the same header again reverses the order

#### Scenario: Search

- **WHEN** a search term is entered
- **THEN** only rows whose address or username matches the term are shown

#### Scenario: AS filter from a group

- **GIVEN** the page is opened with an AS number in its URL
- **WHEN** the page has mounted
- **THEN** the list requests `asn=<n>` and shows the AS filter as active
- **AND** the first render shows the unfiltered state without the AS filter

#### Scenario: Invalid AS number from the URL

- **GIVEN** the URL carries an AS value that is not digits only
- **WHEN** the page has mounted
- **THEN** the value is ignored
- **AND** no request carries it

#### Scenario: Load more

- **GIVEN** the API returned a cursor with the first page
- **WHEN** "load more" is used
- **THEN** the next page is appended to the rows already shown
- **AND** when the API returns no cursor, the control is hidden

## ADDED Requirements

### Requirement: Filter values from the URL are applied only after mount

THE bot list and the groups page SHALL NOT read the query string during rendering. A filter value in the URL (`asn`, `country`) SHALL be read after the page has mounted on the client, and SHALL be applied only when it is valid.

#### Scenario: Cached HTML is the same for every query string

- **WHEN** the HTML of `/en/threat-landscape/bots?asn=64500` and of `/en/threat-landscape/bots` are compared
- **THEN** both contain the same markup

#### Scenario: Architecture rule

- **WHEN** the architecture test reads the threat pages and composables
- **THEN** a read of `route.query` is allowed only inside an `onMounted` callback
- **AND** a read in a template, a computed value or the setup body fails the test

### Requirement: Bot list controls match the feed controls

THE feed on the overview and the bot list SHALL use the same filter component, the same controller and the same URL builder. Their filter validation SHALL be identical.

#### Scenario: Same request for the same filter

- **GIVEN** the stage filter is set to the same value in the feed and in the list
- **WHEN** both requests are built
- **THEN** the query strings are identical except for the number of rows
