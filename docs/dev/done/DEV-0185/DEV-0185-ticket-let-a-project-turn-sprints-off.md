---
title: Let a project turn sprints off
type: feature
priority: Medium
reporter: lioneil
labels: [web, cli]
points: 8
sprint: SPRINT-0006
created: 2026-11-21T09:50:45+08:00
updated: 2026-11-25T01:36:40+08:00
links: {blocks: [DEV-0162], relates: [DEV-0086]}
rank: 155136
resolved: 2026-11-25T01:36:40+08:00
---

### Goal

**As someone on a project that works without sprints**, _I want to turn sprints off for the project from Settings_, **so that** _the board shows every ticket as a plain Kanban board and never asks me to plan a sprint_.

### Need / Pain / Gain

DEV-0162 makes the board show only the active sprint's tickets, and every ticket under a banner with Plan a sprint and Turn off sprints while no sprint is active. A project that never plans sprints keeps its Kanban board, and the banner stays until sprints are turned off. The user chose on 2026-11-21 a project setting in `.diskette/config.yml`, changed from the Settings modal or from the banner's Turn off sprints button. Nothing writes `config.yml` after `diskette init` today: `internal/config/config.go` reads it, and no route, command or tool changes it.

### Business Value

diskette works for teams that use Kanban without sprints as well as for teams that run sprints, with one switch the whole team shares.

### Feature checklist

#### Settings entry

A switch "Use sprints" in the Settings modal (`web/src/components/settings/SettingsModal.vue`), on by default, with a hint that says it changes the board for everyone on the project. It is stored in `.diskette/config.yml` (the key's name is settled in the spec, for example `sprints: false`), so it is shared through git. The mockup places it; the modal's Board section holds per-browser choices today, so the switch says it is the project's.

#### Keyboard shortcut

No new key. While sprints are off, G then P (Open Planning) and the drawer's S (Change the sprint) do nothing, and the Keyboard shortcuts modal lists neither them nor the On the Planning page group.

#### Context menu entry

N/A

#### Keyboard navigation

The switch is one Tab stop in the modal's order; Space toggles it, and focus stays on it after the save. While sprints are off, the hidden parts leave the Tab order: the sidebar's Planning row, the app bar's sprint chip, the Sprint filter, the drawer's Sprint crumb, the New ticket modal's Sprint field and the Done column choice.

#### Accessibility

The switch's accessible name is "Use sprints" and its hint is its description. A saved change is announced through the toast's live region. Contrast holds in both themes.

#### Components and styling

Reuses `Switch`, `SettingsCard` and `SettingsSection`. A mockup of the Settings modal with the switch, at 1440 px and 390 px in both themes, is approved before the build. While sprints are off, the board hides Planning (the sidebar row and the page, whose address opens the board), the app bar's sprint chip, the Sprint filter on the board and the Tickets page, the Tickets page's Sprint column and sort, the Done column's sprint choice, the cards' sprint codes, the drawer's Sprint crumb and the New ticket modal's Sprint field. The user chose these on 2026-11-25; hiding adds no element, so no mockup.

#### Responsive layout

At 390 px the switch and its hint fit the modal's width, as the Epics switch does, with no sideways scroll. With sprints off, the New ticket modal's Points field stands alone in its row, and the drawer's breadcrumbs keep their wrap, at both widths.

#### Read-only board

A viewer sees the switch with the project's state, disabled. The server refuses the write from a board that may not change tickets, as it refuses every write (`canWrite`). A viewer's board hides the sprint UI the same way while sprints are off.

#### Empty, loading and error states

The switch shows the state the meta reports. A saved change toasts "Sprints turned off" or "Sprints turned on"; a refused write toasts the server's message and puts the switch back.

#### Live updates

A change from the CLI, an agent or another browser reaches an open board when it next reads the meta; the board that made the change follows at once, hiding or showing the sprint UI with the switch.

#### CLI, MCP and API parity

The meta endpoint reports the setting. A write route under `/api/v1` changes it, with a matching CLI command and MCP tool, named in the spec. Every write keeps the rest of `config.yml` as written, comments and order included.

#### Bulk operations

N/A

#### Documentation

The new command's `--help`, and the README's configuration section, which names the parts of the board that hide while sprints are off.

### Out of Scope

- Which tickets the board's lanes show with sprints off or on, and the banner's Turn off sprints button: DEV-0162, which reads this setting (every ticket and no banner when sprints are off; the active sprint's tickets, or every ticket under the banner, when they are on).

### Additional information

- Source: the user, on 2026-11-21, asked how a project without sprints still views its tickets on the Kanban board, and chose a project setting shown in Settings.
- Design: a mockup of the Settings modal, approved before the build.
- Related: DEV-0162 (blocked by this ticket), DEV-0086 (the Tickets page).
- Open questions: the key's name, and whether turning sprints off while a sprint is active is refused or leaves the sprint as it is.
