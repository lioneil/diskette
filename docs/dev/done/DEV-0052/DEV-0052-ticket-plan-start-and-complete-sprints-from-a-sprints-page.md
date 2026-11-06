---
title: Plan, start and complete sprints from a Planning page
type: feature
priority: Medium
reporter: lioneil
points: 8
parent: DEV-0017
sprint: SPRINT-0002
created: 2026-11-01T15:07:49+08:00
updated: 2026-11-02T13:10:54+08:00
resolved: 2026-11-02T13:10:54+08:00
rank: 88064
---

The sidebar's Sprints entry, a disabled placeholder under "Later" today, becomes a Planning entry in the Views navigation that opens a Planning page: the active sprint, each planned sprint and the backlog on one page, each sprint headed by its card with its ticket rows under it, and the closed sprints in a collapsed group at the bottom. A writer plans a sprint, edits its name, dates and goal, starts a planned one, and completes the active one after a confirmation that names the open tickets and where they will go. It uses the sprint routes from DEV-0051. Moving tickets between the groups is DEV-0053. The page is named Planning to keep it apart from the board's Backlog column.

### Need / Pain / Gain

`web/src/components/sidebar/Sidebar.vue` lists Sprints in its `later` array with the hint "Comes with sprint planning", as a disabled row. The board shows only the active sprint, through the app bar's chip and its details (`SprintChip.vue`, `SprintDetails.vue`); planned and closed sprints are visible only through `diskette sprint list`, and the tickets in no sprint have no view that groups them by sprint. Completing a sprint moves every unresolved ticket to the lowest-numbered planned sprint, or out of any sprint when none is planned (`CompleteSprint` in `internal/domain/sprints.go`), and the CLI does it without first showing which tickets will move.

### Business Value

Planning, starting and closing a sprint happen on the board where the tickets are reviewed, without switching to a terminal. The sprints and the backlog share one page, so the tickets a sprint holds and the tickets waiting for one are read together. The confirmation shows the carry-over before it happens, so nobody finds moved tickets afterwards.

### User Story

As someone running sprints, I want one page that lists every sprint with its tickets and the backlog, and lets me plan, edit, start and complete the sprints, so that I can run a sprint from the board.

### Acceptance Criteria

1. [ ] **Given** the sidebar, **when** the user picks Planning, **then** `/planning` opens. The entry sits in the Views navigation under Board with the `IllustrationPlanning` drawing, "Sprints" no longer appears under "Later", and Planning carries `aria-current="page"` on this page. The Board entry, which sets `aria-current="page"` unconditionally today, carries it only on the board.
2. [ ] The page lists the active sprint first, then each planned sprint in code order, then a Backlog group of the open tickets in no sprint, then a collapsed "Closed sprints" toggle with a count, newest sprint first once opened. An open ticket is one whose column is not in `workflow.resolved` (`done` and `archived` in `.diskette/config.yml`).
3. [ ] Each sprint group is headed by the sprint card: name, code, state as text, dates, goal, ticket count with points tally ("N tickets, P points"), a points bar of done over scope points, and the ⋯ menu. The active sprint also shows its pace tick and its days left, worded as the chip words them (`useSprintDays`), and a Complete button. A planned sprint shows a Start button.
4. [ ] The Backlog group's heading reads "Backlog" and "N tickets, P points", with no bar, no state badge and no Start. A ticket without points adds nothing to a tally.
5. [ ] Each group shows its ticket rows under its head by default. A row shows a drag handle (for writers, on hover and focus, with its drag behavior arriving in DEV-0053), the type glyph, code, title, column, priority mark, assignee avatar and a points badge, which a ticket without points does not have.
6. [ ] The chevron on a group's head collapses and expands its rows. Which groups are collapsed, and whether the Closed sprints toggle is open, are kept per viewer in browser storage.
7. [ ] **Given** write access, **when** the user picks "Plan a sprint" (or presses `N`), **then** a dialog asks for a name (required), a start date, an end date and a goal, and Save plans the sprint, adds its group among the planned sprints and moves focus to it.
8. [ ] **Given** write access, **when** the user picks Edit on a sprint, **then** the same dialog opens filled in, and Save sends the change with the hash the page read. **Given** the sprint changed since, **then** the dialog keeps the typed values and shows the conflict notice the ticket editor uses (`ConflictNotice.vue`).
9. [ ] **Given** a planned sprint and no active sprint, **when** the user picks Start, **then** a confirmation opens on the Sprints illustration with "Start SPRINT-0003?" and "It becomes the active sprint, committed to 5 tickets, 14 points." (or "committed to no tickets."), then a panel with the sprint's name, code, Planned badge, goal, dates, length and scope, and the tickets it commits to (or "No tickets yet. Tickets added after the start count as added scope."). A sprint without dates shows the ones starting fills in, today and 13 days on, with "Set when it starts"; a start date still ahead shows "Begins in N days". Start sprint starts it, moves it to the top and shows its committed points; Cancel changes nothing. While another sprint is active, Start is disabled and its tooltip says "Complete SPRINT-0001 first".
10. [ ] **Given** the active sprint, **when** the user picks Complete, **then** a confirmation opens on the Task List Clipboard Check illustration with "Complete SPRINT-0002?", lists each open ticket with its code, title and points, and names where they go: "Move 3 open tickets (8 points) to SPRINT-0003 Next", or "to the backlog" when no sprint is planned. Complete sprint closes the sprint and moves its group into the Closed sprints; Cancel changes nothing. With no open tickets the confirmation says every ticket is done.
11. [ ] **Given** a project with no sprints, **then** the page shows only the empty state, with no Backlog group. Once any sprint exists the Backlog group shows. With only closed sprints, the Backlog group's heading carries "Plan a sprint to move tickets into it."
12. [ ] **Given** the page, **when** the user opens a ticket from a row, **then** the ticket drawer opens over the page at `/planning/<code>`, closing it returns to `/planning`, and focus returns to the ticket's row.
13. [ ] `G` then `P` opens Planning from any page, `G` then `B` opens the board, and `N` plans a sprint on the Planning page (writers). The old `G` then `S` and `G` then `L` are not defined.
14. [ ] **Given** a viewer without write access, **then** the page shows every sprint, its tickets and the backlog with no Plan, Edit, Start or Complete control and no drag handle.
15. [ ] **Given** the page is open, **when** a sprint is planned, edited, started or completed from the CLI, an agent or another browser, **then** the page shows the change without a reload.
16. [ ] In every modal with a form (the sprint dialog, the New ticket modal and any other), the footer buttons are as tall as the text fields, and a required field shows a red asterisk after its label, drawn by CSS from the input's `:required` state. Date fields are a native `<input type="date">` as tall as the text fields.

### Feature checklist

#### Settings entry

N/A: nothing on the page is a setting, and there is no project setting for sprints. Which groups are collapsed and whether the "Closed sprints" toggle is open are per-viewer conveniences kept in browser storage under new `PREFERENCES` keys in `web/src/preferences.js`, `diskette.planning.collapsed` (by project folder, as `lanes` is) and `diskette.planning.closed`.

#### Keyboard shortcut

`G` then `P` opens Planning from any page, `G` then `B` opens the board, and `N` plans a sprint while the Planning page is open (writers only). `G` then `S` and `G` then `L`, proposed earlier for the Sprints and Backlog pages, are not defined. None of the keys runs while the user types in a field, while a dialog, menu or the palette is open, or with Ctrl, Cmd or Alt held. Checked against `web/src/composables/useShortcutTable.js`: `g`, `p`, `b` and `n` are free on the board, and while the ticket drawer is open the second key of a `G` sequence is taken by the sequence before the drawer's keys see it. No browser reserves a plain letter. The table gains a "Go to" group (`G` then `P`, `G` then `B`) and an "On the Planning page" group (`N`), which the Keyboard shortcuts modal lists from the table. The command palette (`web/src/composables/useCommands.js`) gains "Go to Planning" and "Plan a sprint" showing the same keys. Two-key sequences are new to the table's `matches`; this ticket adds them, and the Epics and Reports tickets add their own rows.

#### Context menu entry

Each sprint card has a context menu, opened by a right click, the Menu key or Shift+F10 on the focused card, with the items of its ⋯ button in this order: Edit (a new Lucide pencil icon), Start (`IconZap`) on a planned sprint, Show its tickets on the board (`IconColumns3`, which sets the board's Sprint filter as `useSprintFilter` does), and Copy code (`IconCopy`). Escape closes it and returns focus to the card. The menu has no Complete item, because the active card's Complete button is always beside it. The context menu component is the one DEV-0037 introduces for cards; whichever ticket ships first builds it on `DropMenu`. The ticket rows' own menu, with Move to sprint, comes with DEV-0053.

#### Keyboard navigation

Tab order: the Plan a sprint button in the page heading, then each sprint head's chevron, Start or Complete button and ⋯ button in page order, with the ticket rows as one Tab stop (roving `tabindex`, landing on the last focused row), then the Closed sprints toggle and, once open, its rows as one Tab stop. In the rows, Up and Down move between rows across the groups and skip collapsed groups, Home and End go to the first and last row, and Enter opens the focused ticket in the drawer. On a chevron, Enter or Space collapses or expands its group. The dialog opens with focus in Name, Tab goes through Start, End, Goal, Cancel and Save, Enter in a one-line field saves, and Escape cancels with focus back on the control that opened it. Escape in the drawer returns focus to the ticket's row. After Save focus goes to the planned or edited sprint's chevron; after Start to the started sprint's chevron; after Complete to the sprint that received the open tickets, or to the Backlog group's chevron when they went to the backlog.

#### Accessibility

The page has one `h1`, "Planning". Each group is a `section` or `article` labelled by its name, its rows are a list, and a sprint's state is written as text ("Active", "Planned", "Closed"), never shown by color alone. A row's column is shown by its name beside the status dot. The points bar is decorative (`aria-hidden`) beside its numbers in text, as in `SprintDetails.vue`. Each chevron is a button with `aria-expanded` and an accessible name such as "Tickets of Sprint Planning". Drag handles are `aria-hidden`, since DEV-0053 gives the keyboard its own way to move a ticket. `useAnnounce` reads each change: "Planned SPRINT-0003", "Started SPRINT-0002, 21 points committed", "Completed SPRINT-0002, 3 tickets moved to SPRINT-0003". A disabled Start uses `aria-disabled` and names its reason through `aria-describedby`. Focus rings and contrast use the board's tokens in both themes, and collapsing a group has no animation under `prefers-reduced-motion`, which Gesso's global rule in `imago-components.css` already enforces.

#### Components and styling

Reuses `Button`, `Modal`, `TextField`, `TextArea`, `ConfirmDialog` with `useConfirm`, `DropMenu`, `SectionLabel`, `ConflictNotice`, `SkeletonLines`, `TypeGlyph`, `PriorityMark`, `Avatar`, `IllustrationPlanning`, `IllustrationSprints` and the bar and pace styles of `SprintDetails.vue`, with Gesso's `page-head`, `card`, `badge`, `bar` and `meter` classes. New: `web/src/pages/planning/index.vue` and its route in `web/src/router.js`, a `SprintGroup` component (the sprint card with its rows), a `BacklogGroup` component, a `PlanningRow` component, a `SprintDialog` for planning and editing, a `useSprintWrites` composable, and the plan, edit, start and complete calls in `web/src/api/sprints.js`, which holds only `listSprints` today. `useTicketRoute` learns the `/planning/<code>` shape. The mockup at `progress/mockup/` is approved. Uppercase text, such as the Closed sprints toggle, is set in the sans-serif face, as are the titles of the empty and error states ("No sprints yet.", "Cannot load the sprints.").

#### Responsive layout

At 1440 px the groups form one column up to about 880 px wide beside the sidebar and a row is one line with every field. At 390 px the groups fill the width inside 16 px gutters, the Start or Complete button and the ⋯ button stay on the sprint head's row, a row wraps onto further lines (the code line, the title, the column), the drag handle is hidden, and the dialogs and menus rise as bottom sheets as the Settings modal does. Long names and goals wrap. No sideways scroll at either width.

#### Read-only board

A viewer without write access (`can_write` false) sees every sprint, its tickets, the backlog and every number. The Plan a sprint, Edit, Start and Complete controls and the drag handles are absent, the ⋯ button and the context menu hold only Show its tickets on the board and Copy code, and `N` is left out of the Keyboard shortcuts modal. With no sprints the empty state reads "No sprints yet. Plan one with `diskette sprint new`." The server refuses the sprint write routes with 403.

#### Empty, loading and error states

- Loading: skeleton groups with rows from `SkeletonLines`.
- No sprints: only the empty state, with `IllustrationSprints` over a plain paragraph "No sprints yet." and the Plan a sprint button for a writer, or "No sprints yet. Plan one with `diskette sprint new`." for a reader. No Backlog group shows.
- Only closed sprints: the Backlog group's heading carries "Plan a sprint to move tickets into it."
- No closed sprints: the Closed sprints toggle is hidden. A sprint with no tickets says "No tickets in this sprint." to a reader and "No tickets. Drag tickets here." to a writer once DEV-0053 allows the drop, and an empty Backlog says "No tickets."
- Load error: the empty state's layout, with `IllustrationServerError` (the Streamline Freehand server error drawing with its 404 redrawn as 503, already in `web/src/components/illustrations/` beside `IllustrationNotFound`, its accent paths in `--error`) over a plain paragraph "Cannot load the sprints." and a Retry button (`useRetryButton`).
- Toasts: "Planned SPRINT-0003", "Saved SPRINT-0003", "Started SPRINT-0002, 21 points committed", "Completed SPRINT-0002: 13 points done, 3 tickets moved to SPRINT-0003" (the CLI's wording). A refused write toasts the server's message.

#### Live updates

The page reads `useSprints()` and the board's tickets (`useBoard`), which `useLiveUpdates` reloads on every event, so a change from the CLI, an agent or another browser appears within the 150 ms debounce, and the rows and tallies follow the tickets. An edit dialog left open while the sprint changes elsewhere keeps the typed values; Save then gets 409 and shows `ConflictNotice` with the version on disk, offering to take it or keep the typed values.

#### CLI, MCP and API parity

Every action uses a DEV-0051 route: planning `POST /api/v1/sprints` (`diskette sprint new`, `sprint_new`), editing `PATCH /api/v1/sprints/{code}` (`diskette sprint edit`, `sprint_edit`), starting `POST /api/v1/sprints/{code}/start` (`diskette sprint start`, `sprint_start`), completing `POST /api/v1/sprints/{code}/complete` (`diskette sprint complete`, `sprint_complete`). The list matches `diskette sprint list` and `sprint_list`. The backlog group's tickets are the open tickets with no sprint, which `diskette list` shows with the `sprint=none` query that DEV-0053 adds; until then the page filters them in the browser.

#### Documentation

N/A for `--help`, the README and the wiki: the Keyboard shortcuts modal lists the new keys, and no README or wiki page describes the board's pages.

### Out of Scope

- The burndown chart (DEV-0055) and the velocity chart (DEV-0056).
- Moving tickets between sprints and the backlog, reordering them, and the row menu with Move to sprint, which are DEV-0053. The rows here are read-only.
- Editing a sprint's retro, deleting a sprint, and a configurable default length.

### Additional Information

- Parent: DEV-0017. Blocked by DEV-0051 (sprint routes). DEV-0053 and DEV-0055 build on this page; DEV-0055 adds its burndown to the active sprint's group.
- Related: DEV-0033 (the sprint chip), DEV-0037 (card context menu), DEV-0026 (keyboard navigation across the app), DEV-0054 (the Epics page follows this page's drawer route shape).
- Decided at the mockup review (2026-11-02): one Planning page replaces the planned Sprints and Backlog pages; the drawer route is `/planning/<code>`, closing to `/planning`; the `G` sequences are `G` then `P` and `G` then `B`; the date fields are a native `<input type="date">` in `TextField`, as tall as the text fields.
- Estimated at 8 and kept whole: the groups with their heads, rows and states (about 5) and the plan, edit, start and complete dialogs with the form-modal fix (about 3) divide, but the dialogs open from the groups, so the first half alone would ship a page with no way to act on a sprint.
