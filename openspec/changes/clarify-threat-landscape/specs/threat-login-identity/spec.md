# threat-login-identity Specification

## Purpose

A login attempt in the honeypot carries the username it tried and the client UUID it sent. Visitors see the username of each login attempt, and the client UUID in shortened form with a plain explanation of what kind of UUID it is.

## ADDED Requirements

### Requirement: Each session shows the username it logged in with

EACH session in the bot detail SHALL show the session's `username` through `BotText` in its header, labelled "Username" (de: "Benutzername"). An empty username SHALL show the localised marker "(leer)" (de) or "(empty)" (en), styled distinctly. A `null` username SHALL show nothing.

#### Scenario: Name shown

- **GIVEN** a session with username `steve`
- **WHEN** the bot detail is shown
- **THEN** the session header shows `steve` through `BotText`

#### Scenario: Empty name

- **GIVEN** a session with username `""`
- **WHEN** the bot detail is shown in German
- **THEN** the session header shows "(leer)" in a style different from a name

#### Scenario: Missing name

- **GIVEN** a session with username `null`
- **WHEN** the bot detail is shown
- **THEN** the session header shows no username and no marker

#### Scenario: Name is bot text

- **GIVEN** a username that contains a line break or a bidirectional override
- **WHEN** the session is shown
- **THEN** the characters are shown in visible form, as `BotText` shows any bot text

### Requirement: The client UUID is shown shortened

EACH session with a `clientUuid` SHALL show its first eight characters followed by an ellipsis (for example `1a2b3c4d…`), in a monospace span. The page SHALL NOT render the full UUID, because the API does not send it. A `null` `clientUuid` SHALL show nothing.

#### Scenario: Shortened

- **GIVEN** a session with `clientUuid` `1a2b3c4d`
- **WHEN** the bot detail is shown
- **THEN** the session header shows `1a2b3c4d…`

#### Scenario: Absent

- **GIVEN** a session with `clientUuid` `null`
- **WHEN** the bot detail is shown
- **THEN** no UUID is shown for that session

#### Scenario: Invalid value

- **GIVEN** a bot document with a session whose `clientUuid` is not eight hexadecimal characters
- **WHEN** the document is parsed
- **THEN** the document is rejected as an invalid response, and no value is rendered

### Requirement: The UUID kind is labelled in the page language

EACH session with a `clientUuidKind` SHALL show the kind as a label next to the UUID: `offline` as "Offline-UUID passend zum Namen" (de) or "offline UUID matching the username" (en); `other` as "eigene UUID" (de) or "own UUID" (en). A `null` kind SHALL show no label. No other kind value SHALL be accepted by the parser.

#### Scenario: Offline

- **GIVEN** a session with `clientUuidKind` `offline`
- **WHEN** the bot detail is shown in English
- **THEN** the label reads "offline UUID matching the username"

#### Scenario: Other

- **GIVEN** a session with `clientUuidKind` `other`
- **WHEN** the bot detail is shown in German
- **THEN** the label reads "eigene UUID"

#### Scenario: Unknown kind

- **GIVEN** a session with a `clientUuidKind` value outside the listed values
- **WHEN** the document is parsed
- **THEN** the document is rejected as an invalid response

### Requirement: The login identity is explained in the FAQ

THE FAQ SHALL carry one entry that explains usernames and client UUIDs in offline mode: that a username is what the client sent, that an offline UUID is derived from the username, that the same name gives the same UUID, that the page shows the first eight characters of the UUID, and that an "own UUID" means the client did not use the default for the name. The entry SHALL NOT say that a UUID identifies a person.

#### Scenario: Entry present

- **WHEN** the FAQ is read in either language
- **THEN** a question about usernames and UUIDs is listed with an answer

#### Scenario: No identification claim

- **WHEN** the answer is read
- **THEN** it does not state that a UUID or a username identifies a person

### Requirement: Login identity text exists in German and English

EVERY label, marker and explanation of this capability SHALL exist as a key in `i18n/locales/de.json` and `en.json`, and no key SHALL be missing in one language.

#### Scenario: Keys match

- **WHEN** the message key tests run
- **THEN** every key of this capability exists in both locales
