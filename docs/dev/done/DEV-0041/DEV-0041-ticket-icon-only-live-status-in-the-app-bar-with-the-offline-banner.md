---
title: Icon-only live status in the app bar, with the offline banner pointing at it
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
sprint: SPRINT-0001
created: 2026-10-31T00:20:05+08:00
updated: 2026-10-31T01:11:57+08:00
resolved: 2026-10-31T01:11:57+08:00
rank: 119808
---

The app bar's Live/Offline pill becomes a round icon in its state's colour, and the offline banner gets a caret that points up at it.

### Need / Pain / Gain

The pill spends app bar width on a word, and the banner that appears when the connection drops has no visible tie to the status it explains.

### Business Value

A quieter app bar, and an offline state that reads as one message: the red icon says what changed, and the banner under it says what to do.

### User Story

As someone working on the board, I want the connection status as a small coloured icon, with the offline banner pointing at it, so that I can see which status the banner explains.

### Acceptance Criteria

1. [x] **Given** the live connection is up, **then** the app bar shows a round green icon with Lucide `radio-tower`, with no text, and when a change arrives it pulses three times: a ring and the outer arcs beat every 900 ms, and the inner arcs beat on their own 1350 ms cycle, so the effect ends at 4.05 s.
2. [x] **Given** the connection drops, **then** the icon turns red and shows Lucide `unplug`, with no text.
3. [x] **Given** the offline banner is showing, **then** a small caret on its top edge points at the centre of the offline icon, at 1440 px and at 390 px, and follows the icon when the window resizes.
4. [x] The icon's accessible name is "Live" or "Offline", and it keeps the `role="status"` and the tooltip it has today.

### Feature checklist

#### Settings entry

N/A: the status reflects the connection and has nothing to configure.

#### Keyboard shortcut

N/A: the icon is a status display and has no action.

#### Context menu entry

N/A: no context menu applies to the app bar status.

#### Keyboard navigation

N/A: the icon stays out of the Tab order, as the pill is today. The banner's Retry button is unchanged.

#### Accessibility

`role="status"` with the accessible name "Live" or "Offline", so a screen reader announces the change. The icon colours are the existing `--success` and `--error` on their soft backgrounds in both themes. The pulse stays off under reduced motion. The caret is decorative.

#### Components and styling

Reuses `IconUnplug` and the `.callout.warning.dk-banner` banner. Adds `IconRadioTower` (Lucide `radio-tower`). The caret is a `::before` on the banner, in the banner's colour and border. Mockup: `docs/dev/done/DEV-0041/progress/mockup/index.html`.

#### Responsive layout

The icon is 28 px at both widths, and the caret follows the icon's measured centre, so it points at the icon at 1440 px and at 390 px, where the keyboard button is hidden.

#### Read-only board

Unchanged: a viewer without write access sees the same status icon beside the Read-only badge.

#### Empty, loading and error states

The icon shows Live until the event stream reports a drop, as the pill does today. No toast copy changes.

#### Live updates

The icon is the live status itself: it switches the moment the event stream connects or drops.

#### CLI, MCP and API parity

N/A: browser-only status display.

#### Documentation

N/A: no help text or wiki page names the pill.

### Out of Scope

- Changing the banner's copy or its Retry button.
- The Read-only badge.

### Additional Information

- Design: `docs/dev/done/DEV-0041/progress/mockup/index.html`
- Related: DEV-0040 (drawer offline heading)
- Open questions: none
