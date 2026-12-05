# threat-landscape-page Specification

## Purpose

Visitors of onelitefeather.net can see, in both languages, what the honeypot recorded: how much automated traffic reached a Minecraft server address, which source addresses sent it, what each source did and how, and when it was last online. The pages are honest about what the figures are and what they are not, and they publish source addresses only under the rules in the privacy notice.

## ADDED Requirements

### Requirement: The overview and the bot list exist in both languages at fixed paths

THE website SHALL serve the overview at `/de/threat-landscape` and `/en/threat-landscape`, and the bot list at `/de/threat-landscape/bots` and `/en/threat-landscape/bots`. The overview SHALL be titled "Bedrohungslage" in German and "Threat landscape" in English, and SHALL contain exactly one top-level heading with that title. The bot list SHALL be titled "Bots" in both languages.

#### Scenario: German overview

- **WHEN** `/de/threat-landscape` is opened
- **THEN** the page responds with status 200
- **AND** its one top-level heading is "Bedrohungslage"

#### Scenario: English overview

- **WHEN** `/en/threat-landscape` is opened
- **THEN** the page responds with status 200
- **AND** its one top-level heading is "Threat landscape"

#### Scenario: Bot list

- **WHEN** `/en/threat-landscape/bots` is opened
- **THEN** the page responds with status 200
- **AND** its one top-level heading is "Bots"

### Requirement: Each bot has a detail page at its source address

THE website SHALL serve a detail page for every source address at `/de/threat-landscape/bots/<ip>` and `/en/threat-landscape/bots/<ip>`. The page SHALL show the address as its top-level heading.

#### Scenario: Known address

- **GIVEN** the statistics API returns a bot for the address
- **WHEN** `/en/threat-landscape/bots/<ip>` is opened
- **THEN** the page shows the address as its heading
- **AND** it shows the facts and the sessions of that bot

#### Scenario: Unknown address

- **GIVEN** the statistics API answers 404 for the address
- **WHEN** the detail page is opened
- **THEN** the page shows the not-found state with a link back to the bot list
- **AND** the HTML shell carries `noindex` (see the decision on the HTTP status in `design.md`, D2)

#### Scenario: Text that is not an IP address

- **WHEN** the detail page is opened for a path segment that is not an IP address
- **THEN** the page shows the not-found state
- **AND** the browser sends no request to the statistics API for it

### Requirement: The page explains the honeypot and its limits before the figures

THE overview SHALL explain, before the figures, in plain language: what a honeypot is; that the server it describes is a Minecraft server that only observes connections; that it records connection details, commands and short text excerpts but no passwords; that the figures describe only what one server address receives, not the whole internet; and that a listed address is the source of a scan, not a verdict about its owner.

#### Scenario: Limits are stated

- **WHEN** the overview is read from top to bottom
- **THEN** the statement that the figures describe one address appears before the first figure

#### Scenario: No password is claimed to be collected

- **WHEN** the explanation is read
- **THEN** it states that passwords are not recorded

#### Scenario: No verdict about an address

- **WHEN** the explanation of the bot list or of a bot detail page is read
- **THEN** it states that a listed address is a source of scans, not a judgement about the person or organisation behind it

### Requirement: Totals are shown for the selected range

THE overview SHALL offer the ranges 24 hours, 7 days and 30 days, with 7 days selected by default. For the selected range it SHALL show the totals handshakes, status pings, login attempts, commands, chat messages, payloads and unique sources, using the values the statistics API returns.

IF the API returns `null` for `uniqueSources`, THEN the unique-sources tile SHALL show "not available" and the other tiles SHALL be unchanged.

#### Scenario: Default range

- **WHEN** the overview is opened without any choice
- **THEN** the seven-day range is selected and its totals are shown

#### Scenario: Thirty-day range

- **WHEN** the 30-day range is selected
- **THEN** all seven totals are shown with their values

#### Scenario: Unique sources not available

- **GIVEN** the API returns `uniqueSources: null`
- **WHEN** the overview is shown
- **THEN** the unique-sources tile shows "not available"
- **AND** the other totals are shown

### Requirement: A time series shows status pings and login attempts

THE overview SHALL show status pings and login attempts over the selected range as a time series, using the resolution the API returns for that range, and SHALL label the time zone used.

#### Scenario: Series for seven days

- **WHEN** the seven-day range is shown
- **THEN** the chart has one point for each six-hour step the API returned

### Requirement: Rankings are short and labelled

THE overview SHALL show the top countries, client brands, commands, protocol versions and payload kinds as lists of at most ten entries, each with its count, in descending order of count. THE page SHALL label the catch-all entry as "other".

#### Scenario: Top countries

- **WHEN** the API returns twelve countries
- **THEN** the overview lists ten of them in descending order of count

#### Scenario: Catch-all command

- **WHEN** the API returns the command `other`
- **THEN** the page labels it "other" and does not invent a command name for it

### Requirement: The live feed shows the newest sessions and refreshes while visible

THE overview SHALL show the newest sessions across all bots and SHALL refresh them every 60 seconds while the page is visible.

#### Scenario: Entry content

- **GIVEN** the feed has entries
- **WHEN** the feed is shown
- **THEN** each entry shows the time, the source address as a link to that bot's detail page, the country and the furthest stage reached
- **AND** the feed shows at most the 50 entries the API returns

#### Scenario: Refresh while visible

- **GIVEN** the overview is visible
- **WHEN** 60 seconds have passed since the last refresh
- **THEN** the feed requests the newest entries once

#### Scenario: Paused while hidden

- **GIVEN** the page is hidden
- **WHEN** 60 seconds pass
- **THEN** the feed sends no request
- **AND** when the page becomes visible again, the feed requests the newest entries once immediately

#### Scenario: Failed refresh keeps the entries

- **GIVEN** the feed shows entries from a successful refresh
- **WHEN** the next refresh fails
- **THEN** the entries stay on the page
- **AND** the page states the time of the last successful refresh

### Requirement: The bot list shows one row per source address

THE bot list SHALL show one row per source address with the address, the AS organisation, the country, the first and last seen times, the number of sessions, the furthest stage reached, the last client brand and up to five usernames. Each address SHALL link to its detail page.

#### Scenario: Row content

- **GIVEN** the API returns a bot with five usernames
- **WHEN** the bot list is shown
- **THEN** the row shows all listed facts
- **AND** the row links to the bot's detail page

### Requirement: The bot list filters, sorts and pages its rows

THE bot list SHALL offer filters for stage and country and a search over address and username. It SHALL offer sorting by last seen, first seen and number of sessions, with last seen as the default. It SHALL show 50 rows per page.

#### Scenario: Default order

- **WHEN** the bot list is opened
- **THEN** the rows are sorted by last seen, newest first

#### Scenario: Search

- **WHEN** a search term is entered
- **THEN** only rows whose address or username matches the term are shown

#### Scenario: Load more

- **GIVEN** the API returned a cursor with the first page
- **WHEN** "load more" is used
- **THEN** the next page is appended to the rows already shown

#### Scenario: No further page

- **GIVEN** the API returned no cursor
- **WHEN** the bot list is shown
- **THEN** the "load more" control is hidden

### Requirement: The bot detail shows what the bot did, how and when

THE detail page SHALL show the last seen time, the first seen time, the AS organisation and country, the number of sessions, the furthest stage, the last client brand and the usernames of the bot. It SHALL show its most recent 20 sessions, newest first, and for each session its events in the order they happened: time, event, command, text and payload kind.

The stages SHALL be labelled "ping", "login", "chat or command" and "payload" in the page language.

#### Scenario: Last seen

- **GIVEN** the bot was last seen two hours ago
- **WHEN** the detail page is shown in English
- **THEN** the last seen time reads "2 hours ago"
- **AND** the absolute time is shown with the Europe/Berlin zone

#### Scenario: Events in order

- **GIVEN** a session with three events
- **WHEN** the session is shown
- **THEN** the events are listed in the order of their time

### Requirement: Bot-supplied text is rendered as escaped plain text

THE page SHALL render every value a bot supplied (usernames, client brands, chat text, commands, server addresses and payload text) as plain text. THE page SHALL NOT render such a value as HTML, SHALL NOT turn any part of it into a link, and SHALL break long values inside their container so that the page never scrolls horizontally.

Control characters and bidirectional override characters in such a value SHALL be shown in a visible form instead of taking effect.

#### Scenario: Markup is shown as text

- **GIVEN** a username that contains an HTML image tag with an error handler
- **WHEN** the bot is shown
- **THEN** the page shows the characters of the tag as text
- **AND** the page contains no image element created from it

#### Scenario: URL is not a link

- **GIVEN** a chat text that contains an `https://` address
- **WHEN** the session is shown
- **THEN** the address is shown as text
- **AND** no link element contains it

#### Scenario: Long value wraps

- **GIVEN** a server address of 255 characters without spaces
- **WHEN** it is shown on a 360 pixel wide screen
- **THEN** it wraps inside its container
- **AND** the page does not scroll horizontally

### Requirement: Detail pages are not indexed; overview and list are

THE bot detail pages SHALL carry `noindex, follow` in their robots meta tag and in their edge response headers, and SHALL NOT appear in the sitemap.

THE overview and the bot list SHALL be indexable, SHALL appear in the sitemap in both languages with the alternate link to the other language, and SHALL carry a meta description in the page language.

#### Scenario: Detail page is noindex

- **WHEN** a bot detail page is requested
- **THEN** its robots meta tag contains `noindex`

#### Scenario: Sitemap lists the overview and the list, not the bots

- **WHEN** the sitemap is read
- **THEN** it contains `/de/threat-landscape`, `/en/threat-landscape`, `/de/threat-landscape/bots` and `/en/threat-landscape/bots`
- **AND** it contains no bot detail page

### Requirement: Cached HTML carries no figures, addresses or bot text

THE HTML of every page SHALL NOT contain statistics, source addresses or bot-supplied text. Those values SHALL be requested by the browser after the page has loaded.

#### Scenario: Shell without data

- **WHEN** the HTML of `/en/threat-landscape/bots` is read
- **THEN** it contains the explanation and the loading state
- **AND** it contains no source address

### Requirement: Loading, empty and not-found states are explicit

THE pages SHALL show a loading state while a request is pending, an empty state when every total of the selected range is zero, and a not-found state when the address is unknown.

#### Scenario: Empty period

- **GIVEN** every total of the selected range is zero
- **WHEN** the overview is shown
- **THEN** the page states that no data exists yet for this period

#### Scenario: Loading

- **GIVEN** a request is pending
- **WHEN** the page is shown
- **THEN** a loading state is shown in place of the figures

#### Scenario: Unknown address

- **GIVEN** the statistics API answers 404 for the address
- **WHEN** the detail page is shown
- **THEN** the page shows the not-found state with a link back to the bot list

### Requirement: Unavailable statistics are reported, not replaced by zeros

IF the statistics API does not answer within 10 seconds, or answers with an error or with a document that does not match the contract, THEN THE page SHALL state in plain words that the figures are currently unavailable and SHALL offer a retry. THE page SHALL NOT show a zero in place of a measurement, and THE rest of the website SHALL NOT be delayed.

#### Scenario: API unavailable

- **GIVEN** the statistics API answers 503
- **WHEN** the overview is opened
- **THEN** the page states that the figures are currently unavailable and offers a retry
- **AND** no total or list shows the value zero in place of a measurement

#### Scenario: API slow

- **GIVEN** the statistics API does not answer within 10 seconds
- **WHEN** the overview is opened
- **THEN** the request is aborted and the unavailable state is shown
- **AND** other pages of the website load as usual

#### Scenario: Partial data

- **GIVEN** the API returns `uniqueSources: null`
- **WHEN** the overview is shown
- **THEN** the unique-sources tile shows "not available" and the other tiles are unchanged

### Requirement: Times follow the site's date rule

THE pages SHALL show absolute times formatted in the Europe/Berlin zone with the shared formatter of the base layer. THE pages SHALL show relative times ("2 hours ago", "vor 2 Stunden") computed from the current time. THE pages SHALL NOT render a time on the server, so that no value depends on the zone or the clock of the server.

#### Scenario: Absolute time

- **WHEN** a session started at 12:00 UTC in December is shown in German
- **THEN** the page shows 13:00 with the Berlin zone

#### Scenario: Relative time

- **GIVEN** a bot was last seen 3 minutes ago
- **WHEN** the bot list is shown in German
- **THEN** the last seen time reads "vor 3 Minuten"

### Requirement: Country and AS data are credited to DB-IP

THE overview, the bot list and the bot detail page SHALL credit DB-IP for the country and AS data they show, with a link to DB-IP, on the same page.

#### Scenario: Credit on the bot list

- **WHEN** the bot list shows rows with countries
- **THEN** a credit line naming DB-IP and linking to it appears on the same page

### Requirement: Interface text exists in German and English

ALL visible text of the pages SHALL come from translation keys that exist in both the German and the English locale file. THE German pages SHALL show German text, and THE English pages SHALL show English text.

#### Scenario: Keys in both languages

- **WHEN** the locale files are compared
- **THEN** every key of the honeypot section exists in both files

### Requirement: The page makes no promise beyond the data

THE pages SHALL NOT state or imply that the honeypot's figures are a complete count of attacks, a ranking of threats, or a judgement of any address, country, client brand or person.

#### Scenario: Wording check

- **WHEN** the explanation and the captions are read
- **THEN** they describe counts of recorded events and make no claim about the whole internet or about the intent of any client

### Requirement: The privacy notice states purpose and legal basis of the honeypot

THE privacy notice (`pages/privacy.vue`, served at `/de/privacy` and `/en/privacy`) SHALL contain a section on the honeypot that states its purpose, IT security research, and its legal basis, Art. 6(1)(f) GDPR, with the outcome of the balancing.

#### Scenario: Legal basis stated

- **WHEN** the honeypot section is read
- **THEN** it names IT security research as the purpose
- **AND** it names Art. 6 Abs. 1 lit. f DSGVO as the legal basis

### Requirement: The privacy notice states the data, retention, rights and contact

THE honeypot section of the privacy notice SHALL state the data categories, the retention, the right to object and the contact for removal requests. THE "Stand" date of the notice SHALL be updated when the section is added.

The data categories are: source IP address, AS organisation, country, connection and session times, commands, text excerpts of at most 256 characters, usernames, client brand and the server address the client typed.

#### Scenario: Data categories

- **WHEN** the honeypot section is read
- **THEN** it lists the data categories above

#### Scenario: Retention

- **WHEN** the honeypot section is read
- **THEN** it states a retention of 365 days for events and sessions, and that bot records are kept for as long as they have sessions

#### Scenario: Passwords

- **WHEN** the honeypot section is read
- **THEN** it states that passwords are not recorded

#### Scenario: Objection and removal

- **WHEN** the honeypot section is read
- **THEN** it states the right to object under Art. 21 DSGVO
- **AND** it names the contact address for removal requests

### Requirement: A removed address disappears from the pages

WHEN a removal request for an address is granted, THEN the bot pages SHALL answer not-found for that address, and the statistics service SHALL NOT import the address's events again.

#### Scenario: Removed address

- **GIVEN** an address whose removal has been granted
- **WHEN** its detail page is opened
- **THEN** the page shows the not-found state
- **AND** the address does not appear in the bot list or in the live feed

### Requirement: The overview and the bot list are cached at the edge like the other content pages

THE overview, the bot list and the bot detail pages SHALL be cached at the edge under the freshness rule of `/en/**` and `/de/**`. Bot detail pages SHALL additionally carry `robots: noindex, follow` in the route rules.

#### Scenario: Repeated visits

- **WHEN** the overview is requested twice within the freshness window
- **THEN** the second response is served from the edge cache
- **AND** the statistics API is not queried by the server for the second request
