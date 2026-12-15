---
title: Show the archived lane from a Settings toggle
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-20T19:24:21+08:00
updated: 2026-11-20T19:24:44+08:00
rank: 172032
---

### Goal

**As someone looking for an archived ticket on the board**, _I want a "Show the archived lane" switch in the Settings modal_, **so that** _I see archived tickets as a lane and move one back when needed_.

### Need / Pain / Gain

The board leaves out the lanes `.diskette/config.yml` lists under `workflow.hidden`, which is `archived` in a new project. `useBoardView` drops a column with `hidden` set, and `useBoard` loads the tickets through `listTickets()` with no `all` flag, so archived tickets never reach the browser. The `/api/v1` tickets route already takes `all=1` for the hidden columns (`tickets` in `internal/httpserver/api.go`). Asked for by the user on 2026-11-20.

### Business Value

An archived ticket is a toggle away on the board, with no switch to the CLI to find or restore it.

### Feature checklist

#### Settings entry

The Settings modal's Board section gains an "Archived" card under the Epics card, with one `Switch` per lane in `workflow.hidden`, labelled "Show the Archived lane" for `archived`, with the hint "Archived tickets load with the board while this is on." Off by default. Each switch is kept per browser in a new `PREFERENCES` key, `boardHidden: 'diskette.board.hidden'`, holding the shown lane names, and a value that cannot be read restores as off. The card is hidden when the project hides no lane.

#### Keyboard shortcut

None: the setting changes rarely, and Mod+, opens Settings.

#### Context menu entry

N/A: the switch is a setting, and a lane has no context menu.

#### Keyboard navigation

Each switch takes its place in the Settings modal's Tab order after the Epics switch; Space toggles it and focus stays on it. The shown lane is reached as any other lane: Tab and the arrows move between its cards as in the other lanes.

#### Accessibility

Each switch is named by its label, with the hint as its description, as the Epics switch is. The lane has the same name, role and focus rings as the other lanes, in both themes.

#### Components and styling

`SettingsCard` and `Switch`, as the Epics card in `SettingsModal.vue` uses them. The lane is a `KanbanColumn`, placed in the board in its `workflow.columns` order, which puts `archived` last. A mockup of the Settings card and of the board with the Archived lane, at 1440 px and 390 px in both themes, is approved before the build.

#### Responsive layout

The Settings card lays out as the Epics card does at 1440 px and 390 px. The lane follows the board's phone layout like the others. No sideways page scroll.

#### Read-only board

A viewer (`can_write` false) can turn the switch on and see the lane, since it changes only what the browser shows. Moving cards into or out of the lane follows the write rules of every lane: a writer can move a ticket in or out, as `diskette move` does, and a viewer cannot.

#### Empty, loading and error states

A hidden lane with no tickets shows the empty lane every lane shows. Turning a switch on reloads the tickets with `all=1`; the board's existing loading and error states cover the reload. Turning every switch off reloads without `all`.

#### Live updates

While the lane shows, a ticket archived from the CLI, an agent or another browser joins it, and one restored leaves it, as other lanes update.

#### CLI, MCP and API parity

`diskette list --all` already lists the hidden columns, the MCP list tool lists tickets, and the `/api/v1` tickets route takes `all=1`. The switch is browser only, since it changes only the board's view.

#### Bulk operations

The cards of the shown lane can be selected and moved like any other cards; nothing new for selections.

#### Documentation

None: the switch's label and hint say what it does.

### Out of Scope

- Changing `workflow.hidden` from the browser.
- Showing the archived tickets on the Planning page.

### Additional information

- Source: the user's request on 2026-11-20: "add 'Show archived lane' toggle in the settings modal".
- Design: a mockup, approved before the build.
- Related: DEV-0149 added the Epics switch this card mirrors (`useBoardEpics.js`, `PREFERENCES.boardEpics`); DEV-0172 adds bulk actions on selected cards.
- Open questions: none.
