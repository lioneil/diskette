# Plan, start and complete sprints from a Planning page

**Code:** DEV-0052 · **Date:** 2026-11-02 · **Ticket:** [DEV-0052-ticket-plan-start-and-complete-sprints-from-a-sprints-page.md](DEV-0052-ticket-plan-start-and-complete-sprints-from-a-sprints-page.md)

## Summary

The web board gains a Planning page at `/planning`. It lists the active sprint, each planned sprint, the backlog and, collapsed at the bottom, the closed sprints. Each sprint is headed by its card and holds its ticket rows. A writer plans a sprint, edits its name, dates and goal, starts a planned sprint and completes the active one after a confirmation that lists the open tickets and says where they go. Every write calls a sprint route DEV-0051 added, so the Go server and the CLI do not change. Moving tickets between groups is DEV-0053, so every row here is read-only.

## Decisions

From the ticket and the approved mockup (`progress/mockup/index.html`), decided on 2026-11-02:

- One Planning page replaces the planned Sprints and Backlog pages. The drawer route is `/planning/<code>` and closing the drawer returns to `/planning`.
- `G` then `P` opens Planning, `G` then `B` opens the board, and `N` plans a sprint on the Planning page. `G` then `S` and `G` then `L` are not defined.
- Date fields are a native `<input type="date">` in `TextField`, as tall as the text fields.
- Form modal buttons are as tall as the fields, and a required field shows a red asterisk drawn by CSS from `:required`, in the New ticket modal and every other form modal.
- The ⋯ menu and the context menu have no Complete item, because the active card's Complete button is always beside them.
- The load error uses the empty state's layout with `IllustrationServerError`. The states hold plain paragraphs. Uppercase text is set in the sans-serif face.
- The page is read-only for rows. Its Backlog group finds the open tickets with no sprint in the browser, until DEV-0053 adds the `sprint=none` query.

Choices this spec makes where the code leaves room:

- **Data.** The page adds no server call. Sprint cards read `useSprints()` (`GET /api/v1/sprints`, which has each sprint's `hash`, `done_points` and `scope_points` but no tickets). Rows read the board's tickets (`useBoard().tickets`), which have `sprint`, `column`, `priority`, `assignee`, `points`, `type`, `title` and `code`. A sprint's rows are the tickets whose `sprint` is its code. The Backlog's rows are the tickets with no `sprint` whose column is not in the columns that `meta.columns` marks `resolved`. The default ticket list leaves out archived tickets, which is right for rows.
- **Closed sprints.** A completed ticket keeps its `sprint` field and an open one is moved out by completion, so a closed sprint's rows are its completed tickets. Its tally ("N tickets, P points") counts those rows. Its bar and its "of Y points done" line use `done_points` and `scope_points` from the sprint, whose scope includes the tickets that were moved out.
- **Tallies.** Every group's tally counts its rows and adds the points of the rows that have points: "1 ticket, 1 point", "3 tickets, 10 points", "0 tickets, 0 points".
- **Row order.** Rows are in ticket code order, compared as numbers (`DEV-0009` before `DEV-0010`), in every group.
- **Collapse default.** An active or planned sprint and the Backlog start expanded and a closed sprint starts collapsed, as the mockup shows. `diskette.planning.collapsed` holds, per project folder, an object of the viewer's explicit choices, `{ "<group code>": true | false }` with true meaning collapsed, pruned to the sprints that still exist. The Backlog's code in that object is `backlog`. `diskette.planning.closed` holds `true` or `false` for the Closed sprints toggle.
- **Load state.** `useSprints` gains `error` (the last failed load, cleared by a success) and `loaded` (true after the first success), because it swallows failures today. The page shows its skeleton until the first load of the sprints and the tickets has finished (a return visit with the sprints already loaded skips it), and the load error state when the sprints fail to load and none was ever loaded, or when the tickets fail to load and the board has none. A failed reload of a loaded page keeps the page as it is.
- **Where the page loads.** The board loads its tickets when its component mounts, so the Planning page calls `load()` from `useBoard` and `loadSprints()` on mount.
- **Dates and days.** The head line shows `Nov 2 to Nov 15` as `SprintDetails.vue` does (`useSprintDetails.range`), or "No dates". The active sprint shows its days left and pace tick from `useSprintDays.sprintDays`, worded as the chip words them and counted from the server's today, the meta endpoint's `today`, as the chip counts them.
- **Start button.** A planned sprint shows Start while no sprint is active. While one is, Start uses `aria-disabled="true"` (not `disabled`, so it stays focusable and its reason is announced), a `title` and an `aria-describedby` that read "Complete SPRINT-0002 first" naming the active sprint. A press on it does nothing. A planned sprint whose end is before its start, or before the server's today when it has no start, is blocked the same way with "Ends before it starts", because the server refuses an end before the start and fills an unset start with that today. The board reads today from the meta endpoint's `today`, the server's date, and reads the meta again when Start is pressed, so a board left open overnight counts from the new day.
- **Edit rules in the dialog.** The server refuses a changed date on a state that locks it (DEV-0051), so the dialog disables the fields it would refuse: Start on an active or closed sprint, End on a closed sprint. The End field of an active sprint is `required`, because the server refuses an empty end there, and Save checks it the way it checks the name: an empty End shows "End date is required" on the field and sends nothing. Save sends only the fields that differ from the sprint as read, and closes without a request when none differ.
- **Conflict.** The dialog keeps the hash of the sprint as the page read it when the dialog opened. A 409 shows `ConflictNotice` (state `conflict`) above the form: Take theirs reloads the sprints, refills the form from the sprint on disk with its new hash and clears the Name and End messages, Keep mine sends the typed values again with the hash the 409 returned, and Copy mine copies the typed name, dates and goal as text.
- **Complete confirmation.** `ConfirmDialog` shows a message only, so `useConfirm.ask` gains an optional `items` list of `{ code, title, points }` that the dialog renders as rows between the title and the message. The message is "Move N open tickets (P points) to SPRINT-0003 Next" with the lowest-numbered planned sprint's code and name, or "to the backlog" when no sprint is planned, or "Every ticket is done." when no ticket is open. The plan for the move is the same rule `CompleteSprint` applies in `internal/domain/sprints.go`: the lowest-numbered planned sprint, else the backlog.
- **Drawer.** `useTicketRoute` learns the current view from the path (`useCurrentView`). On `/planning` it opens `/planning/<code>` and closes to `/planning`, and it keeps no board filters in the address. The New ticket modal opens the ticket it creates through `useTicketRoute` too, so C and Create on the Planning page open the new ticket at `/planning/<code>`. The page mounts `ItemDetail` in the `#dk-overlays` target as the board does.
- **Context menu.** The menu opens from a right click, the Menu key or Shift+F10 on the sprint card's head, through a new `useContextMenu` composable on `DropMenu`, which `show` places at the pointer when it is given one. Escape returns focus to the control that had it (the card has no tab stop of its own, so the chevron or the ⋯ button). The DEV-0037 card menu can reuse the composable.
- **Show its tickets on the board.** The item sets the board's Sprint filter to that sprint (as `useSprintFilter` does) and goes to `/board`.
- **Columns in the sidebar.** A column row in the sidebar on the Planning page goes to the board first and then isolates the column, whether or not it is already the one left open, because the lanes are not on this page. Its tooltip there reads "Show only <column>".
- **Keys.** The shortcut table gains a `go` group ("Go to": `G` then `P`, `G` then `B`) with `sequence` rows and a `planning` group ("On the Planning page": `N`, write only). A new `useKeySequence` holds the 1500 ms window after `G`. No key runs while the user types, while a dialog, menu or the palette is open, or with Ctrl, Cmd or Alt held.
- **Form modals.** One rule in `src/styles/app.css` sets the control height of a dialog that contains a `<form>`: its text inputs and its footer buttons are 41 px tall. A second rule draws the red asterisk. The New ticket modal and the typed confirmation of `ConfirmDialog` gain a `<form>` around their fields and the Title field is `required`. The Add document modal has no footer and its Add button already matches its field, so it keeps its own rule.

## Design

### Page structure

`/planning/:code?` renders `src/pages/planning/[code].vue`, which calls `useOpenTicket()` and renders `PlanningView`. `PlanningView` holds, in order: the heading row (`h1` "Planning" and the Plan a sprint button with its `N` key cap, for writers), then one of four bodies.

| State | Body |
|---|---|
| loading | three skeleton cards (`aria-busy`), each with title, subtitle, bar and three `SkeletonLines` rows |
| error | the empty state's layout: `IllustrationServerError`, the paragraph "Cannot load the sprints.", a Retry button (`useRetryButton`) that loads the sprints and the tickets again |
| no sprints | the empty state's layout: `IllustrationSprints`, the paragraph "No sprints yet." and a Plan a sprint button for a writer, or "No sprints yet. Plan one with `diskette sprint new`." for a reader. No Backlog group |
| ready | a list of the active sprint's group, the planned sprints' groups in code order and the Backlog group, then (when any sprint is closed) the Closed sprints toggle with its count and, once open, the closed groups newest first |

A group is an `article` labelled by its heading. A sprint's group head holds the chevron, the name (`h2`, `h3` inside Closed sprints), the code, the state as text ("Active", "Planned", "Closed"), the dates, the tally, Start or Complete, and the ⋯ button, then the goal, the points bar with its numbers and the rows. The Backlog's head holds the chevron, "Backlog" and its tally, with a hint "Plan a sprint to move tickets into it." when no sprint is active or planned.

### Rows

A row is a `button` in a list item: a drag handle (`aria-hidden`, shown on hover and focus for a writer, absent on a closed sprint and for a reader, inert until DEV-0053), the type glyph, the code, the title, the column's status dot and name, the priority mark, the assignee avatar (or the unassigned avatar) and a points badge that a ticket without points does not have. Rows are one Tab stop through roving `tabindex`; Up, Down, Home and End move between the rows shown in the list the row belongs to, skipping collapsed groups; Enter and click open the ticket. A second list (the closed sprints' rows) is its own Tab stop. Closing the drawer returns focus to the row of the ticket it shows, or to the row of the ticket it opened on when that ticket has no row, or to the row that takes Tab.

### Writes

| Action | Call | Toast | Announcement | Focus afterwards |
|---|---|---|---|---|
| Plan | `POST /api/v1/sprints` `{name, goal, start, end}` (empty fields left out) | `Planned SPRINT-0003` | same | the new group's chevron |
| Edit | `PATCH /api/v1/sprints/{code}` with the changed fields and `expected_hash` | `Saved SPRINT-0003` | same | that group's chevron |
| Start | `POST /api/v1/sprints/{code}/start` | `Started SPRINT-0002, 21 points committed` | same | that group's chevron |
| Complete | `POST /api/v1/sprints/{code}/complete` after the confirmation | `Completed SPRINT-0002: 13 points done, 3 tickets moved to SPRINT-0003` (or `no tickets moved`, or `to the backlog`) | `Completed SPRINT-0002, 3 tickets moved to SPRINT-0003` | the group that received the tickets, or the Backlog's chevron |

After each success the page reloads the sprints and the tickets. A refused write toasts the server's message as a warning and leaves the dialog open with its values. Only a 409 on Edit goes to the conflict notice.

### Menus

The ⋯ button and the context menu hold, for a writer: Edit (`IconPencil`), Start (`IconZap`, a planned sprint only, `aria-disabled` with the reason while another sprint is active), Show its tickets on the board (`IconColumns3`), Copy code (`IconCopy`). A reader's menu holds the last two.

### Keys

| Keys | Action | Scope |
|---|---|---|
| `G` then `P` | open `/planning` | everywhere |
| `G` then `B` | open `/board` | everywhere |
| `N` | plan a sprint | the Planning page, writers |

The command palette gains "Go to Planning" (G then P) and, on the Planning page for writers, "Plan a sprint" (N).

### Live updates

No new event code. `useLiveUpdates` reloads the tickets (150 ms debounce) and the sprints on every event, and the page's groups are computed from both, so a change from the CLI, an agent or another browser appears without a reload. An open dialog is not refilled.

### Parity

Every action calls a route DEV-0051 added: `diskette sprint new`, `sprint edit`, `sprint start` and `sprint complete`, and the MCP tools `sprint_new`, `sprint_edit`, `sprint_start` and `sprint_complete`. The list is `diskette sprint list` and `sprint_list`. The Backlog group matches `diskette list` with the `sprint=none` query once DEV-0053 adds it.

## Acceptance Criteria

1. Given the sidebar, when the user picks Planning, then `/planning` opens. The entry is in the Views navigation under Board with the `IllustrationPlanning` drawing, "Sprints" no longer appears under "Later", and Planning has `aria-current="page"` on this page. The Board entry has it only on the board.
2. The page lists the active sprint first, then each planned sprint in code order, then a Backlog group of the open tickets in no sprint, then a collapsed "Closed sprints" toggle with a count, newest sprint first once opened. An open ticket is one whose column is not in `workflow.resolved`.
3. Each sprint group is headed by the sprint card: name, code, state as text, dates, goal, "N tickets, P points", a points bar of done over scope points, and the ⋯ menu. The active sprint also shows its pace tick, its days left and a Complete button. A planned sprint shows a Start button.
4. The Backlog group's heading reads "Backlog" and "N tickets, P points", with no bar, no state badge and no Start. A ticket without points adds nothing to a tally.
5. Each group shows its ticket rows under its head by default. A row shows a drag handle (writers, on hover and focus, inert until DEV-0053), the type glyph, code, title, column, priority mark, assignee avatar and a points badge, which a ticket without points does not have.
6. The chevron on a group's head collapses and expands its rows. Which groups are collapsed, and whether the Closed sprints toggle is open, are kept per viewer in browser storage.
7. Given write access, when the user picks "Plan a sprint" (or presses `N`), then a dialog asks for a name (required), a start date, an end date and a goal, and Save plans the sprint, adds its group among the planned sprints and moves focus to it.
8. Given write access, when the user picks Edit on a sprint, then the same dialog opens filled in, and Save sends the change with the hash the page read. Given the sprint changed since, then the dialog keeps the typed values and shows the conflict notice the ticket editor uses.
9. Given a planned sprint and no active sprint, when the user picks Start, then a confirmation opens on the Sprints illustration with "Start SPRINT-0003?" and "It becomes the active sprint, committed to 5 tickets, 14 points." (or "committed to no tickets."), then a panel with the sprint's name, code, Planned badge, goal, dates, length and scope, and the tickets it commits to (or "No tickets yet. Tickets added after the start count as added scope."). A sprint without dates shows the ones starting fills in, today and 13 days on, with "Set when it starts"; a start date still ahead shows "Begins in N days". Start sprint starts it, moves it to the top and shows its committed points; Cancel changes nothing. While another sprint is active, Start is disabled and its tooltip says "Complete SPRINT-0001 first". The dates and the days ahead count from the server's today, so the dialog shows the dates the start records. A sprint whose end is before its start, or before that today when it has no start, cannot start: Start is disabled, its tooltip says "Ends before it starts", and no dialog opens.
10. Given the active sprint, when the user picks Complete, then a confirmation opens on the Task List Clipboard Check illustration with "Complete SPRINT-0002?", lists each open ticket with its code, title and points, and names where they go: "Move 3 open tickets (8 points) to SPRINT-0003 Next", or "to the backlog" when no sprint is planned. Complete sprint closes the sprint and moves its group into the Closed sprints. Cancel changes nothing. With no open tickets the confirmation says every ticket is done.
11. Given a project with no sprints, then the page shows only the empty state, with no Backlog group. Once any sprint exists the Backlog group shows. With only closed sprints, the Backlog group's heading shows "Plan a sprint to move tickets into it."
12. Given the page, when the user opens a ticket from a row or the search palette, then the ticket drawer opens over the page at `/planning/<code>` and closing it returns to `/planning`. Focus then goes to the row of the ticket the drawer shows; when that ticket has no row, to the row of the ticket the drawer opened on; and when neither has a row, to the row that takes Tab in the first list that has rows.
13. `G` then `P` opens Planning from any page, `G` then `B` opens the board, and `N` plans a sprint on the Planning page (writers). The old `G` then `S` and `G` then `L` are not defined.
14. Given a viewer without write access, then the page shows every sprint, its tickets and the backlog with no Plan, Edit, Start or Complete control and no drag handle.
15. Given the page is open, when a sprint is planned, edited, started or completed from the CLI, an agent or another browser, then the page shows the change without a reload.
16. In every modal with a form (the sprint dialog, the New ticket modal and any other), the footer buttons are as tall as the text fields, and a required field shows a red asterisk after its label, drawn by CSS from the input's `:required` state. Date fields are a native `<input type="date">` as tall as the text fields.
17. A row's button is named by what the row shows: the type as a word, the code, the title, the column, the priority, "assigned to <full name>" or "unassigned", and "<n> points" ("1 point") when the ticket has points. The Plan a sprint button is named "Plan a sprint": its `N` key cap is hidden from screen readers, and `aria-keyshortcuts="N"` names the key.
18. Given the Edit dialog of the active sprint, when the user clears End and presses Save or Enter, then the dialog stays open, the End field shows "End date is required", and no request is sent.
19. Given the Planning page, when the user presses C, types a title and presses Create, then the ticket is created, its drawer opens over the page at `/planning/<code>`, and closing the drawer returns to `/planning`.

## Feature checklist coverage

Each subsection of the ticket's checklist and the criteria and checks that cover it:

| Checklist item | Covered by |
|---|---|
| Settings entry | N/A (no setting). The two preference keys are covered by VP-3 |
| Keyboard shortcut | VP-8 |
| Context menu entry | VP-9 |
| Keyboard navigation | VP-9 and VP-5 to VP-7 for focus after each action |
| Accessibility | VP-9, and the announcements in VP-5 to VP-7 |
| Components and styling | VP-2, VP-11 and the final lint and build |
| Responsive layout | VP-9 |
| Read-only board | VP-10 |
| Empty, loading and error states | VP-4 |
| Live updates | VP-11 |
| CLI, MCP and API parity | VP-5 to VP-7 (each write matches its CLI command), VP-11 |
| Documentation | N/A (the Keyboard shortcuts modal lists the new keys, VP-8) |

## Verification Plan

### VP-1: The route, the sidebar entry and the drawer route (AC1, AC12, AC19)

- **Preconditions:** a served scratch project with one active sprint and some tickets in it; the unit tests for `useTicketRoute` and `useCurrentView`.
- **Expectations:** the sidebar's Views navigation lists Board then Planning with its drawing, Planning has `aria-current="page"` on `/planning` and on `/planning/<code>`, the Board entry has it only on `/board` paths, and "Sprints" is gone from Later. A click on a row opens `/planning/<code>` with the drawer over the page, Escape or the close button returns to `/planning`, and focus is on that row. The palette opens a ticket at `/planning/<code>`. A drawer that J, K or the palette moved to a ticket with no row closes with focus on the row of the ticket it opened on, or on the row that takes Tab when that row is gone. C, a title and Create on the page open the new ticket at `/planning/<code>` with the drawer over the page, and closing it returns to `/planning`.
- **Verified when:** `npm test` passes the route and New ticket tests and the Manual steps show the address, the drawer and the focus ring as described.

### VP-2: Groups, order, heads, tallies and rows (AC2, AC3, AC4, AC5)

- **Preconditions:** a scratch project with a closed, an active and a planned sprint, backlog tickets with and without points, and a done ticket in the active sprint.
- **Expectations:** the groups run active, planned (code order), Backlog, Closed sprints toggle. The Backlog holds only open tickets with no sprint. Heads, tallies, the bar, the pace tick, the days left, the Start and Complete buttons and the rows match the Design. A ticket without points has no badge and adds nothing to a tally.
- **Verified when:** `npm test` passes the grouping tests and the Manual steps show the values in the walkthrough.

### VP-3: Collapse and the Closed sprints toggle are remembered (AC6)

- **Preconditions:** the same project; browser storage cleared.
- **Expectations:** a chevron collapses and expands its rows, `aria-expanded` follows, and after a reload the same groups are collapsed and the Closed sprints toggle is as left. A closed sprint starts collapsed. A key for a sprint that no longer exists is dropped.
- **Verified when:** `npm test` passes the collapse tests and the Manual steps show the state after a reload.

### VP-4: Loading, empty, error and no-closed states (AC11)

- **Preconditions:** a project with no sprint (empty state), a project with only a closed sprint, a stopped server (error state), and a slowed response (loading).
- **Expectations:** the skeleton shows while loading; the error state shows "Cannot load the sprints." with Retry, which loads again; the empty state shows "No sprints yet." with the Plan a sprint button for a writer and no Backlog group; with only closed sprints the Backlog heading shows "Plan a sprint to move tickets into it."; with no closed sprint the toggle is absent; an empty sprint says "No tickets in this sprint." and an empty Backlog says "No tickets."
- **Verified when:** `npm test` passes the state tests and the Manual steps show each state.

### VP-5: Plan and edit, with the conflict (AC7, AC8, AC16, AC18)

- **Preconditions:** a served scratch project, write access, a second terminal for the CLI.
- **Expectations:** Plan a sprint and `N` open the dialog with focus in Name; Save with a blank name is refused in the field; Save plans the sprint (`diskette sprint list` shows it), toasts "Planned SPRINT-0004", announces it and puts focus on its chevron. Edit opens the dialog filled, disables the dates that the sprint's state locks, Save with End cleared on the active sprint is refused in the End field with no request, and Save sends only changed fields with the hash read. A change made from the CLI while the dialog is open gives the conflict notice on Save with the typed values kept; Take theirs, Keep mine and Copy mine each do what the Design says.
- **Verified when:** `npm test` passes the dialog tests and the Manual steps show the CLI list and files matching.

### VP-6: Start (AC9)

- **Preconditions:** one active and one planned sprint, then none active.
- **Expectations:** while a sprint is active, Start on the planned sprint is `aria-disabled`, its tooltip and description say "Complete SPRINT-0002 first", and a press does nothing. With no active sprint, Start opens the confirmation with the Sprints illustration, "Start SPRINT-0003?", the commitment line, the sprint panel and its tickets, and focus on Cancel; Cancel changes nothing; a sprint with no dates shows today and 13 days on with "Set when it starts". With the server run under a time zone on another calendar day than the browser, the dialog shows the server's today. A planned sprint with no start and an end before the server's today, and one whose file was edited by hand to end before it starts, show Start `aria-disabled` with the tooltip "Ends before it starts", and a press opens no dialog. Start sprint starts it (`diskette sprint list` shows it active), the group moves to the top with its committed points, the toast reads "Started SPRINT-0003, 1 point committed" and focus is on its chevron.
- **Verified when:** `npm test` passes the action tests and the Manual steps show the CLI state.

### VP-7: Complete (AC10)

- **Preconditions:** an active sprint with two open tickets and one done ticket, and a planned sprint; then an active sprint with every ticket done; then an active sprint with no planned sprint.
- **Expectations:** the confirmation opens on the clipboard check illustration, lists each open ticket with code, title and points and the message "Move 2 open tickets (8 points) to SPRINT-0003 Cart fixes"; Cancel changes nothing; Complete closes the sprint, moves the two tickets, moves the group into Closed sprints, toasts the CLI's wording and puts focus on the receiving sprint's chevron. With every ticket done the message is "Every ticket is done." With no planned sprint the message ends "to the backlog" and focus goes to the Backlog's chevron.
- **Verified when:** `npm test` passes the confirmation tests and the Manual steps show the CLI state.

### VP-8: Keys and the palette (AC13)

- **Preconditions:** the board and the Planning page open; the ticket drawer open once.
- **Expectations:** `G` then `P` opens Planning and `G` then `B` opens the board from the board, the Planning page and with the drawer open; a second key after 1500 ms or after another key does nothing special; `N` opens the Plan a sprint dialog on the Planning page only and not for a reader; none of the keys runs in a field, with a dialog, menu or the palette open, or with Ctrl, Cmd or Alt held. The Keyboard shortcuts modal lists "Go to" and "On the Planning page" groups, without `N` for a reader, and `G S` and `G L` do nothing. The palette lists "Go to Planning" and "Plan a sprint".
- **Verified when:** `npm test` passes the shortcut tests and the Manual steps show the keys.

### VP-9: Menus, keyboard navigation, accessibility and layout (AC3, AC5, AC17)

- **Preconditions:** the served project at 1440 px and 390 px wide, light and dark.
- **Expectations:** the ⋯ button and a right click, the Menu key and Shift+F10 on a head open the same menu with the items in the Design, Escape closes it and returns focus. Tab visits Plan a sprint, each chevron, Start or Complete and the ⋯ button in order and the rows as one stop; arrows, Home, End and Enter work in the rows; focus goes where the Writes table says. The page has one `h1`, labelled groups, state as text and decorative bars. A row's accessible name reads its type, code, title, column, priority, "assigned to <full name>" or "unassigned" and "<n> points", and Plan a sprint's reads "Plan a sprint" with `aria-keyshortcuts="N"`. At 390 px a row wraps, the handle is hidden, Start or Complete and ⋯ stay on the head's first row, dialogs and menus are bottom sheets and nothing scrolls sideways.
- **Verified when:** `npm test` passes the menu, navigation and row name tests and the Manual steps show the behaviour at both widths.

### VP-10: A viewer without write access (AC14)

- **Preconditions:** unit tests with `can_write` false; a second device for the Manual check.
- **Expectations:** no Plan a sprint, Edit, Start, Complete or drag handle shows, the menu holds Show its tickets on the board and Copy code only, `N` does nothing and is not listed, and the empty state reads "No sprints yet. Plan one with `diskette sprint new`." The server answers a sprint write from that device with 403.
- **Verified when:** `npm test` passes the read-only tests and, with the second device, the page shows the reader view.

### VP-11: Live updates and the form modals (AC15, AC16)

- **Preconditions:** the served project and a second terminal; the New ticket modal and the Plan a sprint dialog.
- **Expectations:** `diskette sprint new`, `sprint edit`, `sprint start` and `sprint complete` run in the second terminal change the open page within about a second with no reload, and ticket moves from `diskette move` update the rows and tallies. In both dialogs the footer buttons and the text and date inputs are the same height, and the Title and Name labels end in a red asterisk drawn by CSS.
- **Verified when:** the Manual steps show both and `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` pass.

## Amendments

- 2026-11-13, bug DEV-0071: AC17 added. The spec listed a row's parts and the Plan a sprint key cap and said nothing about the names a screen reader reads: a row read the assignee's initials, a bare number for the points and nothing for the type, and the button read "Plan a sprint N".
- 2026-11-13, bug DEV-0072: AC12 changed from "when the user opens a ticket from a row, then the ticket drawer opens over the page at `/planning/<code>`, closing it returns to `/planning`, and focus returns to the ticket's row" to the palette opening the ticket over the page and the three rows focus can go to. The spec said nothing about a drawer that J, K or the palette had moved to a ticket with no row: closing it left focus on the page body. The palette opened every ticket at `/board/<code>`, so it took the user off the Planning page. The Design's Rows paragraph and VP-1 changed to match.
- 2026-11-13, bug DEV-0075: AC18 added. The spec made End `required` on the active sprint and said nothing about Save with it empty: the dialog sent `end: ""`, the server refused it and the user saw only a toast. The Design's edit rules and VP-5 changed to match.
- 2026-11-14, review of DEV-0075: the Design's Conflict paragraph now says Take theirs clears the Name and End messages. It said only that the form refills from disk, and a message refused before the conflict stayed under a field that now held the sprint's own value.
- 2026-11-14, bug DEV-0077: AC19 added. The spec said how a row and the palette open a ticket on the Planning page and said nothing about the New ticket modal: after Create the app went to `/board/<code>` and the user left the page. The Design's Drawer paragraph and VP-1 changed to match.
- 2026-11-20, bug DEV-0076: the Decisions' Columns in the sidebar changed from "goes to the board first and then isolates the column, because the lanes are not on this page" to isolating the column whether or not it is already the one left open, with the tooltip "Show only <column>". The row toggled the isolation, so a pick of the isolated column opened the board with every lane shown and its tooltip offered "Show every column".
- 2026-11-21, bug DEV-0079: AC9 changed: the dates and the days ahead count from the server's today in place of the browser's, and a sprint with no start whose end is before that today cannot start, with the tooltip "Ends before it starts". The spec said nothing about whose today the dialog used or about an end before today: near midnight in another time zone the dialog showed a start the server would not write, and a sprint with no start and a past end showed an inverted range and a negative length, then the server refused the start. The Decisions' Start button paragraph and VP-6 changed to match.
- 2026-11-21, review of DEV-0079: AC9 changed from blocking "a sprint with no start whose end is before that today" to blocking a sprint whose end is before its start, or before that today when it has no start. A sprint file edited by hand can end before it starts: `diskette check` accepts it, the start refuses it, and the dialog showed it inverted. The Decisions' Start button paragraph and VP-6 changed to match.
- 2026-11-21, bug DEV-0079: the Decisions' Dates and days paragraph now counts the active sprint's days left and pace tick from the server's today. The card counted from the browser's date while the Start dialog and the server used the server's, so a sprint just started for the server's day read one day more than it has when the browser was a day behind.
