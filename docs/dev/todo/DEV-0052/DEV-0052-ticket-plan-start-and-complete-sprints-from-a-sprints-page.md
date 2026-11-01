---
title: Plan, start and complete sprints from a Sprints page
type: feature
priority: Medium
reporter: lioneil
points: 5
parent: DEV-0017
sprint: SPRINT-0002
created: 2026-11-01T15:07:49+08:00
updated: 2026-11-01T15:11:55+08:00
---

The sidebar's Sprints entry, a disabled placeholder under "Later" today, opens a Sprints page that lists the active, planned and closed sprints with their dates, goal and points. A writer plans a sprint, edits its name, dates and goal, starts a planned one, and completes the active one after a confirmation that names the open tickets and where they will go. It uses the sprint routes from DEV-0051.

### Need / Pain / Gain

`web/src/components/sidebar/Sidebar.vue` lists Sprints in its `later` array with the hint "Comes with sprint planning", as a disabled row. The board shows only the active sprint, through the app bar's chip and its details (`SprintChip.vue`, `SprintDetails.vue`); planned and closed sprints are visible only through `diskette sprint list`. Completing a sprint moves every unresolved ticket to the lowest-numbered planned sprint, or out of any sprint when none is planned (`CompleteSprint` in `internal/domain/sprints.go`), and the CLI does it without first showing which tickets will move.

### Business Value

Planning, starting and closing a sprint happen on the board where the tickets are reviewed, without switching to a terminal. The confirmation shows the carry-over before it happens, so nobody finds moved tickets afterwards.

### User Story

As someone running sprints, I want a page that lists every sprint and lets me plan, edit, start and complete them, so that I can run a sprint from the board.

### Acceptance Criteria

1. [ ] **Given** the sidebar, **when** the user picks Sprints, **then** `/sprints` opens. The entry moves from "Later" into the Views navigation under Board and carries `aria-current="page"` on this page, and the Board entry, which sets `aria-current="page"` unconditionally today, carries it only on the board.
2. [ ] The page lists the active sprint first, then the planned sprints in code order, then the closed sprints newest first under a collapsed "Closed" heading. Each sprint shows its name, code, state, dates, goal, ticket count and done over scope points with a bar; the active sprint also shows the days left, worded as the chip words them (`useSprintDays`).
3. [ ] **Given** write access, **when** the user picks "Plan a sprint", **then** a dialog asks for a name (required), a start date, an end date and a goal, and Save plans the sprint, lists it among the planned sprints and moves focus to it.
4. [ ] **Given** write access, **when** the user picks Edit on a sprint, **then** the same dialog opens filled in, and Save sends the change with the hash the page read. **Given** the sprint changed since, **then** the dialog keeps the typed values and shows the conflict notice the ticket editor uses (`ConflictNotice.vue`).
5. [ ] **Given** a planned sprint and no active sprint, **when** the user picks Start, **then** the sprint starts, moves to the top and shows its committed points. While another sprint is active, Start is disabled and its tooltip says "Complete SPRINT-0001 first".
6. [ ] **Given** the active sprint, **when** the user picks Complete, **then** a confirmation lists each open ticket with its code, title and points, and names where they go: "Move 3 open tickets (8 points) to SPRINT-0003 Next", or "to the backlog" when no sprint is planned. Complete closes the sprint; Cancel changes nothing. With no open tickets the confirmation says every ticket is done.
7. [ ] Each sprint expands to list its tickets, and picking a ticket opens it in the ticket drawer over the page; closing the drawer returns focus to that ticket.
8. [ ] **Given** a viewer without write access, **then** the page shows every sprint and its tickets with no Plan, Edit, Start or Complete control.
9. [ ] **Given** the page is open, **when** a sprint is planned, edited, started or completed from the CLI, an agent or another browser, **then** the page shows the change without a reload.

### Feature checklist

#### Settings entry

N/A: nothing on the page is a setting. Whether the "Closed" heading is expanded is a per-viewer convenience kept in browser storage under a new `PREFERENCES` key, `diskette.sprints.closed`, in `web/src/preferences.js`.

#### Keyboard shortcut

`G` then `S` opens the Sprints page from any page, and `N` plans a sprint while the Sprints page is open (writers only). Neither runs while the user types in a field, while a dialog, menu or the palette is open, or with Ctrl, Cmd or Alt held. Checked against `web/src/composables/useShortcutTable.js`: `g`, `s` and `n` are free on the board, and while the ticket drawer is open the second key of a `G` sequence is taken by the sequence before the drawer's keys see it. No browser reserves a plain letter. The table gains a "Go to" group (`G` then `B` for the board, `G` then `S`) and an "On the Sprints page" group (`N`), which the Keyboard shortcuts modal lists from the table. The command palette (`web/src/composables/useCommands.js`) gains "Go to Sprints" and "Plan a sprint" showing the same keys. Two-key sequences are new to the table's `matches`; whichever page ticket ships first (this one, DEV-0053 or DEV-0054) adds them.

#### Context menu entry

Each sprint card has a context menu, opened by a right click, the Menu key or Shift+F10 on the focused card, with the items of its ⋯ button in this order: Edit (a new Lucide pencil icon), Start (`IconZap`) on a planned sprint or Complete (`IconSquareCheck`) on the active one, Show its tickets on the board (`IconColumns3`, which sets the board's Sprint filter as `useSprintFilter` does), and Copy code (`IconCopy`). Escape closes it and returns focus to the card. The context menu component is the one DEV-0037 introduces for cards; whichever ticket ships first builds it on `DropMenu`.

#### Keyboard navigation

Tab order: the Plan a sprint button in the page heading, then the sprint list as one Tab stop (roving `tabindex`), then the Closed heading's toggle, then the closed list as one Tab stop. In a list, Up and Down move between sprint cards, Home and End go to the first and last, Enter or Space expands a card's ticket list, Right moves into the expanded list and Left back to the card. Inside a card, Tab reaches its Start or Complete button and its ⋯ button. The dialog opens with focus in Name, Tab goes through Start, End, Goal, Cancel and Save, Enter in a one-line field saves, and Escape cancels with focus back on the control that opened it. After Save focus goes to the planned or edited card; after Start to the started card; after Complete to the sprint that received the open tickets, or to the page heading when they went to the backlog.

#### Accessibility

The page has one `h1`, "Sprints". Each sprint is an `article` labelled by its name, and its state is written as text ("Active", "Planned", "Closed"), never shown by color alone. The points bar is decorative (`aria-hidden`) beside its numbers in text, as in `SprintDetails.vue`. `useAnnounce` reads each change: "Planned SPRINT-0003", "Started SPRINT-0002, 21 points committed", "Completed SPRINT-0002, 3 tickets moved to SPRINT-0003". A disabled Start uses `aria-disabled` and names its reason through `aria-describedby`. Focus rings and contrast use the board's tokens in both themes, and expanding a card has no animation under `prefers-reduced-motion`, which Gesso's global rule in `imago-components.css` already enforces.

#### Components and styling

Reuses `Button`, `Modal`, `TextField`, `TextArea`, `ConfirmDialog` with `useConfirm`, `DropMenu`, `SectionLabel`, `ConflictNotice`, `SkeletonLines`, `TypeGlyph`, `PriorityMark`, `Avatar`, `IllustrationSprints` and the bar and pace styles of `SprintDetails.vue`, with Gesso's `page-head`, `card`, `badge`, `bar` and `meta-grid` classes. New: `web/src/pages/sprints/index.vue` and its route in `web/src/router.js`, a `SprintCard` component, a `SprintDialog` for planning and editing, a `useSprintWrites` composable, and the plan, edit, start and complete calls in `web/src/api/sprints.js`, which holds only `listSprints` today. The mockup at `progress/mockup/` is approved before the UI is built.

#### Responsive layout

At 1440 px the cards form one column up to about 880 px wide beside the sidebar. At 390 px the cards fill the width inside 16 px gutters, the Start or Complete button and the ⋯ button stay on the card's head row, and the dialog fills the width as the Settings modal does. Long names and goals wrap. No sideways scroll at either width.

#### Read-only board

A viewer without write access (`can_write` false) sees every sprint, its tickets and its numbers. The Plan a sprint, Edit, Start and Complete controls are absent, the ⋯ button and the context menu hold only Show its tickets on the board and Copy code, and `N` is left out of the Keyboard shortcuts modal. The server refuses the sprint write routes with 403.

#### Empty, loading and error states

- Loading: skeleton cards from `SkeletonLines`.
- No sprints: `IllustrationSprints` over "No sprints yet." with the Plan a sprint button for a writer, or "No sprints yet. Plan one with `diskette sprint new`." for a reader.
- No closed sprints: the Closed heading is hidden. A sprint with no tickets says "No tickets in this sprint."
- Load error: "Cannot load the sprints." with a Retry button (`useRetryButton`).
- Toasts: "Planned SPRINT-0003", "Saved SPRINT-0003", "Started SPRINT-0002, 21 points committed", "Completed SPRINT-0002: 13 points done, 3 tickets moved to SPRINT-0003" (the CLI's wording). A refused write toasts the server's message.

#### Live updates

The page reads `useSprints()`, which `useLiveUpdates` reloads on every event, so a change from the CLI, an agent or another browser appears within the 150 ms debounce. The expanded ticket lists follow the board's ticket reloads. An edit dialog left open while the sprint changes elsewhere keeps the typed values; Save then gets 409 and shows `ConflictNotice` with the version on disk, offering to take it or keep the typed values.

#### CLI, MCP and API parity

Every action uses a DEV-0051 route: planning `POST /api/v1/sprints` (`diskette sprint new`, `sprint_new`), editing `PATCH /api/v1/sprints/{code}` (`diskette sprint edit`, `sprint_edit`), starting `POST /api/v1/sprints/{code}/start` (`diskette sprint start`, `sprint_start`), completing `POST /api/v1/sprints/{code}/complete` (`diskette sprint complete`, `sprint_complete`). The list matches `diskette sprint list` and `sprint_list`.

#### Documentation

N/A for `--help`, the README and the wiki: the Keyboard shortcuts modal lists the new keys, and no README or wiki page describes the board's pages.

### Out of Scope

- The burndown chart (DEV-0055) and the velocity chart (DEV-0056).
- Moving tickets between sprints, which is the Backlog page (DEV-0053).
- Editing a sprint's retro, deleting a sprint, and a configurable default length.

### Additional Information

- Parent: DEV-0017. Blocked by DEV-0051 (sprint routes). DEV-0055 adds its burndown to this page's active sprint.
- Related: DEV-0033 (the sprint chip), DEV-0037 (card context menu), DEV-0026 (keyboard navigation across the app).
- Open question: how the ticket drawer opens over a page other than the board. `useTicketRoute` builds `/board/<code>` and closes to `/board`, so this page, the Backlog page and the Epics page need a shared route shape, such as `/sprints/<ticket code>`.
- Open question: the date fields. No date picker component exists; a native `<input type="date">` in `TextField` is the smallest choice, and Gesso's `datepick` classes are there if the mockup review wants a picker.
- Open question: the `G` sequences are proposed here for all the planning pages (`G` then `B`, `S`, `L`, `E`, `R`); the mockup review confirms them.
