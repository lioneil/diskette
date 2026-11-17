---
title: Hide epic cards from the board's lanes by default
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
sprint: SPRINT-0005
created: 2026-11-08T23:52:05+08:00
updated: 2026-11-17T18:05:37+08:00
links: {relates: [DEV-0054, DEV-0148]}
rank: 18541
assignee: lioneil
resolved: 2026-11-17T18:05:37+08:00
---

The board's lanes leave epic cards out by default, and a setting brings them back. Epics have their own place on the Planning page's Epics card, and an epic's column follows its tickets, so an epic card in a lane mostly repeats what its tickets already show. Decided by the user on 2026-11-08.

### Need / Pain / Gain

Epic cards share the lanes with the tickets they group: DEV-0017 is a card in In progress beside its own tickets, and DEV-0094 one in Backlog. They take room in the lanes and are never worked on as cards.

### Business Value

The lanes show only the work that moves through them, and a board with many epics stays readable.

### User Story

As someone working the board, I want epic cards out of the lanes unless I ask for them, so that the lanes show only work I pick up.

### Acceptance Criteria

1. [ ] By default no epic card shows in any lane, and the lanes' counts and points leave epics out.
2. [ ] Settings, under Board, has a "Show epics on the board" switch, off by default and remembered in this browser; turning it on shows the epic cards in their lanes at once.
3. [ ] With epics hidden, search (Mod+P) and the command palette still find epics, `/board/DEV-0094` opens the epic in the drawer, and the drawer's J and K skip the hidden epics.
4. [ ] With epics hidden, the board's filters list no epic type option; with them shown, the Type filter offers epic as today.
5. [ ] The read-only board follows the same setting.

### Feature checklist

#### Settings entry

"Show epics on the board", a switch in its own card titled "Epics" in the Settings modal's Board section, after the Done column card, default off, stored in browser storage under a new `PREFERENCES` key, `diskette.board.epics`.

#### Keyboard shortcut

None: the switch is in Settings, reached with Mod+, as today.

#### Context menu entry

N/A

#### Keyboard navigation

The switch is in the Settings modal's Tab order after the Done column options; Space toggles it. Arrow keys between cards skip hidden epics.

#### Accessibility

The switch has its label and a hint, "The Planning page's Epics card lists every epic.", and its state is announced when toggled. Contrast and focus rings as the other Settings controls.

#### Components and styling

A new `Switch` molecule in `web/src/components/controls/`, built from `ControlSelection`, `Sheet`, `ControlHint` and `ControlErrorMessages`: no switch control existed, and the user chose it over a second `RadioGroup` on 2026-11-17. The board's card list leaves out `type: epic` while the setting is off. The Board section's cards are a new `SettingsCard` molecule, which `SettingsSection` stops drawing itself. The user approved the mockup on 2026-11-17, with the switch in its own Epics card and the whole modal's copy rewritten as one set, the "remembered in this browser" reminder dropped from every section.

#### Responsive layout

Unchanged at 1440 px and 390 px.

#### Read-only board

A viewer has the same setting in their browser.

#### Empty, loading and error states

A lane that holds only epics shows its usual empty state when epics are hidden.

#### Live updates

An epic created or moved from the CLI, an agent or another browser stays hidden while the setting is off, and appears in its lane while it is on.

#### CLI, MCP and API parity

N/A: a browser display setting. `diskette list` and the API list epics as today.

#### Bulk operations

N/A

#### Documentation

The Settings hint in Accessibility.

### Out of Scope

- The board's Epic filter and card badges: DEV-0054.

### Additional Information

- Related: the Epics card on the Planning page (DEV-0146) and the automatic epic columns (DEV-0148).
