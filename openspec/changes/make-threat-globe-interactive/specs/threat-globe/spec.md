# threat-globe Specification

## ADDED Requirements

### Requirement: The visitor can turn the globe

THE globe SHALL rotate when the visitor drags with a mouse or a pen. Longitude SHALL be free, and latitude SHALL be clamped to ±80°. On touch, a one-finger drag SHALL rotate the globe horizontally only, and the page SHALL keep its vertical scroll. WHEN the globe container has focus, the arrow keys SHALL rotate the globe by 10°.

#### Scenario: Pointer drag

- **WHEN** the visitor drags the globe with a mouse or a pen
- **THEN** the globe rotates with the drag, and its latitude stays within ±80°

#### Scenario: Touch drag keeps the page scroll

- **WHEN** the visitor drags the globe with one finger on a touch screen
- **THEN** the globe rotates horizontally only, and a vertical drag scrolls the page

#### Scenario: Arrow keys

- **WHEN** the globe container has focus and the visitor presses an arrow key
- **THEN** the globe rotates by 10° in the direction of the arrow

### Requirement: The visitor can zoom the globe

THE globe SHALL zoom between 1× and 6× by the zoom in and zoom out buttons, by ctrl/⌘ + wheel, by a two-finger pinch and by the `+` and `-` keys while the globe container has focus. A plain wheel without ctrl or ⌘ SHALL NOT zoom the globe; it SHALL scroll the page.

#### Scenario: Zoom buttons

- **WHEN** the visitor presses the zoom in button
- **THEN** the zoom increases by one step, and not above 6×

#### Scenario: Ctrl or ⌘ with the wheel

- **WHEN** the visitor turns the wheel while holding ctrl or ⌘
- **THEN** the globe zooms within 1× to 6×

#### Scenario: Plain wheel scrolls the page

- **WHEN** the visitor turns the wheel without ctrl or ⌘ over the globe
- **THEN** the globe does not zoom, and the page scrolls

#### Scenario: Pinch

- **WHEN** the visitor pinches with two fingers on the globe
- **THEN** the globe zooms with the pinch, within 1× to 6×

### Requirement: The visitor can reset the view

THE globe SHALL offer a reset view button, and the `0` key SHALL reset the view while the globe container has focus. A reset SHALL return the globe to the default rotation, centred on the target, at zoom 1.

#### Scenario: Reset button

- **WHEN** the visitor presses the reset view button after turning and zooming the globe
- **THEN** the globe is centred on the target at zoom 1

#### Scenario: Reset key

- **WHEN** the globe container has focus and the visitor presses `0`
- **THEN** the globe is centred on the target at zoom 1

### Requirement: Interaction pauses the auto-rotation

WHILE the visitor interacts with the globe, THE globe SHALL pause its auto-rotation. THE globe SHALL resume the auto-rotation 4 seconds after the last interaction. WHEN the visitor prefers reduced motion, THE globe SHALL NOT rotate automatically and SHALL NOT use inertia after a drag, but manual rotation and zoom SHALL still work.

#### Scenario: Pause and resume

- **WHEN** the visitor drags the globe and then stops
- **THEN** the auto-rotation stays paused, and it resumes 4 seconds after the last interaction

#### Scenario: Reduced motion

- **WHEN** `prefers-reduced-motion: reduce` applies
- **THEN** the globe does not rotate on its own and does not continue after a drag, and the visitor can still rotate and zoom it

### Requirement: The controls are accessible

THE zoom in, zoom out and reset view controls SHALL be real buttons with translated accessible names in every locale the page supports. THE globe container SHALL be focusable, have a translated accessible label, and show a visible focus ring. THE canvas SHALL stay hidden from assistive technology.

#### Scenario: Button names

- **WHEN** the controls are read by a screen reader in any supported locale
- **THEN** each button announces its translated name

#### Scenario: Focus

- **WHEN** the visitor moves the keyboard focus to the globe container
- **THEN** the container shows a visible focus ring and announces its translated label

#### Scenario: Canvas hidden

- **WHEN** the globe is rendered
- **THEN** the canvas is hidden from assistive technology
