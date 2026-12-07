# Tasks: make-threat-globe-interactive

**Ships as:** `feat(threats)`. Proposal pull request `docs(openspec): propose make-threat-globe-interactive`; code pull request `feat(threats): let visitors turn and zoom the threat globe`, opened from the last task.

**Dependencies and order**

- The proposal pull request is merged before the code pull request is opened.
- The change builds on `add-threat-globe`, shipped in 1.49.0.
- The code pull request contains no file under `openspec/`. Checkboxes are ticked in a follow-up pull request.
- Tests follow F.I.R.S.T.: no network, no sleeps or wall-clock waits, an injected `now` instead of the system time and fake timers where a timer is needed, no shared mutable state between tests, and one behaviour per test.
- Each test is written before the code it tests (red, then green). Each red task names its test file.

## 0. Gates

- [ ] 0.1 The proposal pull request `docs(openspec): propose make-threat-globe-interactive` is merged, and `openspec validate make-threat-globe-interactive --strict` passes.

## 1. Tests first (red)

- [ ] 1.1 Red: `tests/threats/globe-view.spec.ts` (new, pure function, injected `now`) covers:
  - a drag delta turns the rotation;
  - the latitude is clamped to ±80°;
  - the zoom is clamped to the range 1 to 6;
  - a zoom step moves the zoom by one step and stays in range;
  - reset returns to the default rotation centred on the target, at zoom 1;
  - a wheel event without ctrl is ignored;
  - the auto-rotation resumes 4 seconds after the last interaction, and not before.
- [ ] 1.2 Red: `tests/threats/globe-section.spec.ts` (extended, happy-dom): the three buttons exist with their translated accessible names; the canvas has `aria-hidden="true"`; the focusable container has a translated label.

## 2. Implementation (green)

- [ ] 2.1 Implement `layers/threats/utils/globeView.ts` (drag delta, latitude clamp, zoom clamp, zoom step, reset). Make 1.1 green.
- [ ] 2.2 Add pointer, wheel, touch and keyboard handling to `layers/threats/components/GlobeCanvas.client.vue`: mouse and pen drag, one-finger horizontal touch with `touch-action: pan-y`, two-finger pinch, ctrl/⌘ + wheel, arrow keys, `+`, `-` and `0`; the auto-rotation pause and resume; reduced motion without inertia.
- [ ] 2.3 Add the three buttons and the focusable container to `layers/threats/components/ThreatGlobe.vue`, with the visible focus ring. Make 1.2 green.
- [ ] 2.4 Add the translated labels of the buttons and the container to every locale file under `i18n/locales/`.

## 3. Verification

- [ ] 3.1 `pnpm lint`, `pnpm typecheck` and the unit tests pass.
- [ ] 3.2 Manual browser check at 360 px and on desktop: drag, pinch or ctrl/⌘ + wheel, buttons, keyboard, reduced motion, and no horizontal page scroll.
- [ ] 3.3 Open the code pull request titled `feat(threats): let visitors turn and zoom the threat globe` from a branch of `main`. It contains no file under `openspec/`.
