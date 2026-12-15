---
title: Card cover setting, CLI line and README
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-25T23:31:00+08:00
updated: 2026-11-25T23:31:00+08:00
links: {relates: [DEV-0044]}
rank: 174080
---

### Goal

**As someone who reads tickets on the board or in the terminal**, _I want a Settings switch that hides card covers, a cover line in `diskette show`, and a README line about covers_, **so that** _covers are my choice, the CLI shows what the card shows, and the feature is documented_.

### Need / Pain / Gain

DEV-0044 shipped card covers, the first image in a ticket's body shown at the top of its card, with no way to turn them off, no line in `diskette show` and no mention in the README. Its feature checklist asked for all three, so they are split here.

### Business Value

A lane full of screenshots can be made compact again, and CLI users and README readers learn that a body image becomes the card's cover.

### Feature checklist

#### Settings entry

A "Show card covers" switch in the Settings modal's Board section, in its own `SettingsCard` beside the Epics card, on by default. It is saved in browser storage under a `diskette.board.covers` key listed in `PREFERENCES` in `web/src/preferences.js`, as `boardEpics` is. Off hides every card's cover; the API still sends `cover`.

#### Keyboard shortcut

N/A: showing an image is not an action, and the switch is one Settings preference among others with no shortcut.

#### Context menu entry

N/A: the switch applies to every card, so no card or lane menu offers it.

#### Keyboard navigation

The switch is reached with Tab in the Board section, after the Epics switch, and toggled with Space, as the Show epics switch is. Focus stays on it after the toggle.

#### Accessibility

The switch is named by its label, "Show card covers". Covers stay decorative with `alt=""`, so the card's accessible name is unchanged either way.

#### Components and styling

The switch reuses `SettingsCard` and the switch control the Epics card uses in `SettingsModal.vue`; no new component or class. The user approves a mockup of the Board section with the new card before the build.

#### Responsive layout

At 1440 px and 390 px the new card lays out as the Epics card does, with no sideways page scroll.

#### Read-only board

The same as a writable board: the switch is a browser preference, so a viewer can use it.

#### Empty, loading and error states

N/A for the switch: it saves to browser storage at once, with no toast, as the Show epics switch does. A card with no cover looks the same with the switch on or off.

#### Live updates

N/A: the switch is a browser preference, so other browsers keep their own choice. Covers changed by a body edit still follow the live update, as DEV-0044 shipped them.

#### CLI, MCP and API parity

`diskette show` prints a `cover` line with the source as written in the body when the ticket has one, and no line otherwise. The API, the MCP resources and `--json` output already carry `cover`. The Settings switch is browser only, since it is a display preference.

#### Bulk operations

N/A: the switch applies to every card at once, so a selection has nothing to act on.

#### Documentation

The README's board section gains a line saying the first image in a ticket's body becomes its card's cover, and that Settings can hide covers. `diskette show --help` needs no change, since it lists no fields.

### Out of Scope

- Choosing a cover other than the first image, for example through a front matter field.
- Changing the cover's look on the card.

### Additional information

- Source: split from DEV-0044 on 2026-11-25, whose feature checklist asked for the Settings switch, the `diskette show` line and the README line; the user asked for DEV-0044 to close without them.
- Design: a mockup of the Settings modal's Board section with the new card, approved before the build.
- Related: DEV-0044 (card covers).
- Open questions: none.
