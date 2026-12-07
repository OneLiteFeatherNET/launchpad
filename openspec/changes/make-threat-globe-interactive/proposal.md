# Proposal: Interactive threat globe

Shipped as `feat(threats)`. Code pull request title: `feat(threats): let visitors turn and zoom the threat globe`.

## Why

The threat landscape page shows a globe that turns on its own and draws arcs to Helsinki. Visitors who want to look at a region more closely, such as Europe or Asia, have to wait until the auto-rotation brings it into view. Where arcs bunch together, a visitor cannot tell the small clusters apart, because the globe is fixed at one size and one angle.

This change lets the visitor take the globe into their own hands: turn it to the region they care about, zoom into a cluster, and return to the default view with one action. The auto-rotation stays for visitors who do nothing.

## What Changes

- **Rotation by drag.**
  - A mouse or pen drag rotates the globe freely. Longitude is free; latitude is clamped to ±80°.
  - A one-finger touch drag rotates horizontally only. The canvas uses `touch-action: pan-y`, so vertical page scroll keeps working.
- **Zoom.**
  - A two-finger pinch zooms.
  - Ctrl/⌘ + wheel zooms. A trackpad pinch arrives as a ctrl+wheel event, so it is covered too.
  - A plain wheel keeps scrolling the page. There is no scroll hijacking.
  - The zoom range is 1× to 6×, applied to the projection scale. The sphere is clipped to the canvas.
- **Buttons.** Three real `<button>` elements: zoom in, zoom out and reset view. Their labels are translated in every locale the page supports.
- **Keyboard.** The globe container is focusable, with a translated `aria-label` and a visible focus ring. The canvas itself stays `aria-hidden`. While the container has focus:
  - the arrow keys rotate by 10°;
  - `+` and `-` zoom;
  - `0` resets the view.
- **Auto-rotation pauses** while the visitor interacts and resumes 4 seconds after the last interaction.
- **Reset** returns to the default view, centred on the target, at zoom 1.
- **Reduced motion.** No auto-rotation and no inertia, as before for the auto-rotation. Manual rotation and zoom still work.
- **View math in a util.** The pure view logic goes into a new, testable `layers/threats/utils/globeView.ts`: apply a drag delta, clamp the latitude, clamp the zoom, step the zoom, and reset.

Out of scope:

- tooltips, clicking arcs, and IP addresses (the existing "no address and no tooltip" requirement stays unchanged);
- any Strix or data change.

## Capabilities

### Modified Capabilities

- `threat-globe`: adds requirements for turning, zooming, resetting, pausing the auto-rotation and the accessible controls. The delta is in `specs/threat-globe/spec.md`.

## Dependencies

- **Proposal pull request** `docs(openspec): propose make-threat-globe-interactive`, merged before the code pull request is opened.
- **Change `add-threat-globe`** builds the globe this change makes interactive. It is shipped in 1.49.0.

## Impact

- `layers/threats/components/GlobeCanvas.client.vue`: pointer, wheel, touch and keyboard handling, and the view state applied to the projection.
- `layers/threats/components/ThreatGlobe.vue`: the three buttons and the focusable container.
- `layers/threats/utils/globeView.ts` (new): the pure view math.
- i18n locale files (`i18n/locales/*.json`): the labels of the buttons and the container.
- `tests/threats/`: new and extended unit and component tests.

Bundle: no new dependency. The globe stays in its lazy chunk.
