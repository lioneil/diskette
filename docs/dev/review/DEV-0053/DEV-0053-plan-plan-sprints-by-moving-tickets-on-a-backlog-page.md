# Move tickets between sprints and the backlog on the Planning page: Implementation Plan

**Code:** DEV-0053 · **Date:** 2026-11-02 · **Ticket:** [DEV-0053-ticket-plan-sprints-by-moving-tickets-on-a-backlog-page.md](DEV-0053-ticket-plan-sprints-by-moving-tickets-on-a-backlog-page.md) · **Spec:** [DEV-0053-spec-plan-sprints-by-moving-tickets-on-a-backlog-page.md](DEV-0053-spec-plan-sprints-by-moving-tickets-on-a-backlog-page.md)

**Estimate:** 8 points: 4 phases (2, 3, 2 and 1 points) and 18 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking. This plan describes the work. A builder writes the code and the tests from the behavior stated here, test first.

**Goal:** A writer moves tickets between the groups of the Planning page by dragging, with Alt+Up and Alt+Down, or from a row menu with a "Move to sprint" submenu, reorders them within their column of a group, and sees every group's tally follow. The query language takes `sprint=none`.

**Design:** The ticket's design and the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0053/progress/mockup/index.html` are approved, so there is no mockup phase. The spec has the decisions, the data flow of a move, the menu and key tables and the Verification Plan. Read the mockup's CSS for `.sp-row`, `.row-actions`, `.sp-drop`, `.sp-lift`, `.sp-would`, `.dk-submenu` and the row menu markup for the values to match.

**Architecture:** Phase 1 changes Go only: `ParseQuery` reads `sprint=none` as the empty sprint value, which the index already matches. Phases 2 to 4 are web only and add no route. A new `useBacklogMoves` composable holds every move (menu, drag and key) and writes through `useTicketWrites` (`saveEdit` for the sprint with the ticket's hash, `move` for the order). `DropMenu` gains a submenu, a separator and a badge. `PlanningRow` becomes a container. `usePlanningDrag` and `usePlanningSortable` run the drag. Each phase ships and tests on its own.

**Tech stack:** Go with the standard `testing` package. Vue 3.5 `<script setup>`, vue-router 4, Vitest 5 with happy-dom (no component test library, so behavior is tested in composables), SortableJS (already a dependency), ESLint with the repo's own rules in `web/eslint/rules/`, Prettier, Stylelint, cspell.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind (no `Co-Authored-By`, no generated-with line, no session URL). No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit subjects. Use `feat(web): ...`, `feat: ...` for Go, `test(web): ...` subjects.
- Comments and JSDoc are plain sentences in the style of the surrounding file, with no em dash, no en dash and no negative parallelism. Whole words in class names (`dk-planning-row-actions`).
- A component's `<script setup>` holds imports, macros, composable calls and reactive declarations only (the `no-littering` rule). Behavior goes in a composable. An event handler in a template is a method reference or one call.
- A composable file is `src/composables/useX.js` and exports one named function, `useX` (the `composable-shape` rule), with JSDoc `@param` and `@returns`. A component documents its props with `@typedef {Object} Props` and `@type {Props}`.
- A `dk-*` class is written by one component only and styled in that component's `<style scoped>`, never in `src/styles/app.css`. Gesso classes (`card`, `badge`, `btn`, `ghost`, `sm`, `icon-only`, `menu-panel`, `mi`) are used as they are.
- Files go where `eslint/rules/folder-structure.js` allows: `src/components/<folder>/<Name>.vue`, `src/composables/useX.js`, `src/components/icons/IconX.vue`, tests in `web/tests/<name>.test.js`.
- Tests that need the DOM or `localStorage` start with `// @vitest-environment happy-dom`. A test of a composable that holds module state loads it with `vi.resetModules()` and a dynamic `import()`, as the existing tests do.
- Ticket codes such as `DEV-0042` and sprint codes such as `SPRINT-0002` in tests are sample data for the board's own tickets and sprints, as in the existing tests.
- Uppercase text on the board uses the sans face. Popovers slide or flip to stay in the window. A new CSS class uses whole words.
- Phase 1 changes Go files only. Phases 2 to 4 change no Go file and add no server route.
- At the end of every web task: run `cd /storage/development/lioneil/diskette/web && npx prettier --write <the files the task changed>`, then `npx vitest run 2>&1 | tail -15` shows every test file passed, and `npx eslint <the same files>` prints no error. At the end of every Go task: `cd /storage/development/lioneil/diskette && gofmt -l ./internal ./cmd` prints nothing and `go test ./... 2>&1 | tail -15` passes.

## Code grounding

Read before building. Each name below was read in the repo on 2026-11-02.

- `internal/index/query.go`: `ParseQuery(argv, all)` appends the value of `sprint=` to `Query.Sprints`; `QueryKeys` lists the keys. `internal/index/index.go`: `List` builds `in("sprint", q.Sprints)` and sorts by workflow column, lane order (`ord`), then code. The `sprint` column is `TEXT NOT NULL` and holds an empty string for no sprint, so `sprint IN ('')` already selects those tickets.
- `internal/domain/list.go`: `Tickets(q)` resolves each sprint value with `SprintCode`, which refuses an empty or unknown reference, so an empty value must pass through unresolved. `internal/cli/list.go` (the `Long` help), `internal/mcpserver/tools.go` (the `query` jsonschema text, line 18) and `internal/httpserver/api.go` (`ParseQuery(strings.Fields(q), all)`) all share `ParseQuery`.
- `internal/domain/sprints.go`: `AddToSprint` and `RemoveFromSprint` (the CLI's `sprint add` and `remove`) and the sprint field edit refuse a closed sprint, in or out. The `added` and `removed` lists of the active sprint are written by the existing reconcile step, which the ticket write triggers.
- `web/src/components/planning/PlanningRow.vue` (a `Button` with the grid, `handle`, `list`, `tabbable` props and `data-row`, `data-list`), `PlanningRows.vue` (the `ul`, the empty `li`), `SprintGroup.vue` (empty text "No tickets in this sprint."), `BacklogGroup.vue` (empty text "No tickets."), `PlanningView.vue`.
- `web/src/composables/usePlanningGroups.js` (`byCode` order, `rowsFor`, `tally`, `completion`), `usePlanningRows.js` (`stepFrom`, `isTabbable`, `remember`), `usePlanningNavigation.js` (`onKeydown` ignores events with Alt, `onFocusin`, focus return after the drawer), `usePlanningCollapse.js`.
- `web/src/composables/useCardMoves.js` (`onMoveKey` and `moveWithin`, the model for the key handling and for the focus after a move), `useLaneSortable.js` (the SortableJS use: `onStart: hold`, put the dragged element back, `move` through the store, `release`), `useDropPosition.js` (`dropPosition`, `placeCard`).
- `web/src/composables/useTicketWrites.js`: `saveEdit(code, fields, hash, said)` returns `{ saved }`, `{ conflict }` or `{ error }` with no retry; `setFields` retries once on 409 (so it is not used here); `move(code, column, position, keepalive)` toasts "Moved X within Y" or "Moved X to Y"; private `run` serializes a ticket's writes and records own hashes.
- `web/src/composables/useDropMenu.js` and `web/src/components/controls/DropMenu.vue`: the panel, `show(el, opener, at)`, the window-capture Escape, `outside`, `dismiss`, `keydown` (Up, Down, Home, End, Tab) and the phone bottom sheet. `useContextMenu.js` opens a `DropMenu` from a right click, the Menu key and Shift+F10. `useSprintMenu.js` is the model for a menu's items and `pick`.
- `web/src/composables/useShortcutTable.js` (the `planning` group has one row, `N`), `useAnnounce.js`, `useToast.js`, `useLiveUpdates.js` (`hold`, `release`), `useCopy.js` (`copyTicketLink`), `useFormat.js` (`count`). Existing tests to extend: `web/tests/useDropMenu.test.js`, `useContextMenu.test.js`, `useTicketWrites.test.js`, `usePlanningGroups.test.js`, `usePlanningRows.test.js`, `usePlanningNavigation.test.js`, and the Go tests `internal/index/query_test.go`, `internal/domain/domain_test.go`, `internal/cli` and `internal/httpserver/api_test.go`, `internal/mcpserver`.
- Icons that exist: `IconExternalLink`, `IconTimer`, `IconArrowUpDown`, `IconLink`, `IconEllipsis`, `IconCheck`, `IconGripVertical`, `IconChevronDown`, `IconChevronUp`, `IconArrowLeft`. `IconChevronRight` and `IconChevronLeft` do not exist and are added.

## Confidence

High for phase 1 (the index already matches the empty sprint). Medium for the submenu in `DropMenu` (it changes a shared menu, so the existing menu tests are the safety net) and for the drag (SortableJS with a custom ghost and `onMove` is the least certain part, so phase 3 starts with a short spike that checks the drop line snaps inside a column's run). The two-write move (sprint, then order) has one failure mode the spec states: the order write fails after the sprint write succeeded.

## Batching

Phase 2 tasks 2.1 to 2.3 can be built in parallel (the submenu, the row container, the group order). 2.4 and 2.5 need them. Phase 3 and 4 follow phase 2. Phase 1 is independent of the rest.

## Phase 1: `sprint=none` in the query language (2 points)

### Task 1.1: Read `sprint=none` in the query

**Files:** `internal/index/query.go`, `internal/index/query_test.go`.

- [x] In `ParseQuery`, a `sprint` term whose value is `none` appends the empty string to `Query.Sprints`. Other values are appended as they are. A comment says an empty value means a ticket in no sprint, which the index stores as an empty string.
- [x] Tests: `sprint=none` gives `Sprints` equal to one empty string; `sprint=none` with `sprint=SPRINT-0002` gives both, in order; `sprint=SPRINT-0002` is unchanged; an unknown key still fails with its suggestion.

### Task 1.2: Let the empty sprint through `Tickets`, and list it

**Files:** `internal/domain/list.go`, `internal/domain/domain_test.go`, `internal/index/index_test.go`.

- [x] In `Tickets`, a sprint value that is the empty string is left as it is, and every other value is resolved with `SprintCode` as now. The doc comment says each sprint is a code, `current`, or empty for no sprint.
- [x] Tests: a project with tickets in the active sprint, a planned sprint and no sprint. `Tickets` with `Sprints: [""]` returns only the ticket in no sprint, in workflow column then lane order; with `""` and a sprint code it returns the union; with `current` it is unchanged; the default list still hides archived tickets and `All` shows them. The index test lists `Query{Sprints: []string{""}}` straight from the index.

### Task 1.3: CLI, MCP and API help and parity

**Files:** `internal/cli/list.go`, `internal/mcpserver/tools.go`, `internal/cli` tests, `internal/mcpserver/mcp_test.go`, `internal/httpserver/api_test.go`.

- [x] The `Long` text of `diskette list` adds "sprint=none names the tickets in no sprint". The `query` jsonschema text of `ticket_search` adds "sprint=none the tickets in no sprint".
- [x] Tests: the CLI `list sprint=none` prints the ticket in no sprint and not the others, and `--json` agrees; `ticket_search` with `query` `sprint=none` returns the same codes; `GET /api/v1/tickets?q=sprint%3Dnone` returns the same codes (the existing API test table shows the style). The help text test, where one exists, checks the new sentence.

### Testing

- [x] **Unit** · Go: `internal/index/query_test.go`, `internal/index/index_test.go`, `internal/domain/domain_test.go`, the CLI list test, `internal/mcpserver/mcp_test.go` and `internal/httpserver/api_test.go` (each case above).
- [x] **Feature** · N/A: Phase 1 has no screen; the three entry points are driven in the Manual.
- [x] **Verification** · Spec VP-1. Tick only after its Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1)*
1. Build the binary: `cd /storage/development/lioneil/diskette && go build -o /tmp/diskette ./cmd/diskette`. Expect no output.
2. Make the scratch project with the commands in the User Testing Guide Setup step 2.
3. In `/tmp/planning-moves` run `/tmp/diskette list sprint=none`. Expect only the tickets that `diskette show` reports with no sprint, in column then lane order.
4. Run `/tmp/diskette list sprint=none status=todo`, then `/tmp/diskette list sprint=none sprint=SPRINT-0002`, then `/tmp/diskette list sprint=current`. Expect the narrowed set, the union, and the active sprint's tickets.
5. Run `/tmp/diskette list --help`. Expect the sentence about `sprint=none`.
6. Run `/tmp/diskette serve --port 7759` in the foreground, and in a second terminal `curl -s 'http://127.0.0.1:7759/api/v1/tickets?q=sprint%3Dnone'`. Expect the same codes as step 3. Stop the server with Ctrl+C.
7. For the MCP tool, run `go test ./internal/mcpserver/ 2>&1 | tail -5`. Expect `ok`, with the `sprint=none` case among the tests.

## Phase 2: The row container, the group order and the row menu with its submenu (3 points)

> Amended 2026-11-02: Task 4.2 lets a done ticket go to the Backlog, with an Undo toast, which replaces the refusal and the omitted Backlog item built in this phase.

### Task 2.1: A submenu, a separator and a badge in `DropMenu`

**Files:** `web/src/components/controls/DropMenu.vue`, `web/src/composables/useDropMenu.js`, `web/src/components/icons/IconChevronRight.vue`, `web/src/components/icons/IconChevronLeft.vue`, `web/tests/useDropMenu.test.js`.

- [x] Item shape: an item may have `submenu` (an array of items with the same fields, usually `menuitemradio` rows), `submenuLabel` (the second panel's `aria-label`), `badge` (text after the label, in a `badge soft` span), or be `{ separator: true }`. A separator renders `<div class="sep" role="separator">` and is skipped by `rows()` and the arrows. The icons copy the stroke and size conventions of `IconChevronDown`.
- [x] `useDropMenu` gains `sub` (the index of the open parent item or -1), `subPos`, and `openSub(i)`, `closeSub(focusParent)`. Placement of the second panel: top aligned with the parent item's top less 6 px, clamped to `8` and `innerHeight - height - 8`; left at the menu's right edge plus 4 px when `right + 4 + width <= innerWidth - 8`, otherwise at the menu's left edge less width less 4 px. It records its side in a `data-side` attribute for the styles and tests.
- [x] Keys: on a parent item Right, Enter, Space and a click open the submenu and focus its ticked row (the first when none is ticked); at desktop width pointing at the item opens it after about 100 ms with focus on the hovered item, pointing at another item of the main panel closes it after about 200 ms unless the pointer reaches the submenu panel first, a click still opens it, a phone ignores hover, and the timers are cleared on close and unmount; inside the submenu Up, Down, Home and End move in it, Left closes it and focuses the parent item; Escape closes the submenu first and the whole menu on the next press (the window-capture Escape handler checks `sub`); Tab closes everything as today. A pick in the submenu emits `pick` with the child's key and closes both panels, restoring focus to the opener as `close(true)` does.
- [x] `outside` treats the second panel as inside, `dismiss` ignores scrolls inside it, and `hide()` closes both.
- [x] Phone (`isPhone`): opening the submenu swaps the sheet's rows for the submenu's, under a first row "Move to sprint" with `IconChevronLeft` (`role="menuitem"`, class `back`), then a separator, then the children. Activating the back row (a click, Enter, Left or Escape) restores the menu with focus on the parent item. There is no second panel on a phone.
- [x] Style: the second panel is a `menu-panel dk-menu dk-submenu` (min-width 200 px) in the same Teleport and the same pop-in animation; a parent item shows a 16 px chevron at its right end; a child's tick column is the existing one; a badge keeps the sans face; `.mi.back .lbl` is semibold. These match the mockup's rules for `.dk-submenu`, `.chev`, `.badge` and `.back`.
- [x] Tests (extend `useDropMenu.test.js`): a menu with a parent opens its submenu with Right, Enter and a click and not with Down; Left and Escape close the submenu and keep the menu open with focus on the parent, and a second Escape closes the menu; a pick in the submenu emits the child's key and closes both; separators are skipped by Up and Down; the side is `right` with room and `left` without (stub `innerWidth` and the boxes); a click inside the second panel is not an outside click; on a phone the back row is first and restores the menu; an item without a submenu behaves as before; with fake timers, hover opens after the delay without moving focus into the panel, hovering another item closes after its delay, entering the panel cancels the close, a click still opens, a phone ignores hover, and closing the menu or unmounting clears a pending timer.

### Task 2.2: Rows by column in workflow order, and the lane and group helpers

**Files:** `web/src/composables/usePlanningGroups.js`, `web/tests/usePlanningGroups.test.js`, `web/tests/usePlanningRows.test.js`.

- [x] `rowsFor(group)` returns the group's tickets in the board array's order, stably sorted by the column's index in `useBoard().columns` (columns the board does not know go last). The Backlog is still the open tickets with no sprint. The code-order comparison is removed from `rowsFor`. `completion` keeps its meaning.
- [x] New returns: `lane(column)` gives the codes of every ticket of that column on the board in array order; `groupOf(code)` gives the group object of a ticket (its sprint, or the Backlog); `groupsInOrder()` gives the active sprint, the planned sprints by code and the Backlog (when any sprint exists), with no closed sprint; `tallyAfter(group, code)` gives the tally string the group would show with the ticket added to it (for a target) or removed from it (for a source), counting its points when it has any.
- [x] `usePlanningRows` shows rows in the new order, so `stepFrom` follows it with no other change.
- [x] Tests: rows in a group sort by column then lane order and ignore the code order; a ticket moved within the board array moves in its group; a column the board does not know goes last; `lane` includes tickets in every group; `groupOf` returns the Backlog for a ticket with no sprint; `groupsInOrder` skips closed sprints; `tallyAfter` counts "1 ticket, 0 points" for an empty target and a ticket with no points, and subtracts for a source; Down and Up in `stepFrom` follow the new order.

### Task 2.3: The row container and its ⋯ button

**Files:** `web/src/components/planning/PlanningRow.vue`, `web/src/components/planning/PlanningRows.vue`, `web/src/composables/usePlanningNavigation.js`, `web/tests/usePlanningNavigation.test.js`.

- [x] `PlanningRow` renders a container `div.dk-planning-row` (hover background, flex, 2 px gap, small radius) holding the row button (`Button variant="bare"` with class `dk-planning-row-button`, the existing grid and slots, `data-row`, `data-list`, `tabindex`, the click that opens the ticket) and the ⋯ button (`Button` with `ghost sm icon-only`, `IconEllipsis`, class `dk-planning-row-actions`, `aria-label="Actions for <code>"`, `aria-haspopup="menu"`, `:aria-expanded`). The ⋯ button is `tabindex` 0 on the list's roving row and -1 elsewhere. The button is in the DOM on every row, because every row has at least Open and Copy link.
- [x] The ⋯ button is hidden (`opacity` 0) until the container is hovered, has focus within, the menu is open for it, or the row is the one with the focus ring. On a phone it is always shown, 40 px by 40 px. The row's accessible name stays "DEV-0042, <title>, <points> points, <column>" on the row button.
- [x] The container's `.source` look (40 percent opacity) and `.lifted` look come from classes the drag sets in phase 3, defined now in the scoped style with the mockup's values.
- [x] `usePlanningNavigation`: `rowOf` still finds `[data-row]` from the row button; a keydown whose target is the ⋯ button is ignored by the arrow handling; `onFocusin` remembers the row when focus is on its ⋯ button as well (it reads `closest('.dk-planning-row')`), so the roving stop follows.
- [x] Tests: focus on a row's ⋯ button remembers that row; Up and Down on the ⋯ button do not move rows; the roving row's ⋯ button is the one with `tabindex` 0 (through `isTabbable`); the arrows between row buttons are unchanged.

### Task 2.4: The row menu and its picks

**Files:** `web/src/composables/usePlanningRowMenu.js`, `web/src/components/planning/PlanningRowMenu.vue`, `web/src/components/planning/PlanningView.vue`, `web/src/components/planning/PlanningRow.vue`, `web/tests/usePlanningRowMenu.test.js`.

- [x] `usePlanningRowMenu()` holds module state: the menu component's `show` (registered by `PlanningRowMenu` on mount), the code the menu is open for. `showFor(code, el, opener, at)` sets the code and calls the registered `show`. `items(code)` returns the spec's menu: for a writer on an open or planned group's row, Open (`IconExternalLink`), Move to sprint (`IconTimer`, `submenu`, `submenuLabel` "Move <code> to"), Move to the top of its group and Move to the bottom of its group (`IconArrowUpDown`, each `disabled` with a hint "Already first" or "Already last" when the ticket is first or last among its column's tickets in the group), a separator, and Copy link (`IconLink`); for a reader or a closed sprint's row, Open and Copy link. The submenu lists the active sprint (badge "Active"), the planned sprints by code, a separator and Backlog, each `role="menuitemradio"` with `checked` for the ticket's current group, keyed `to:<group code>`; Backlog is left out when the ticket's column is resolved. `pick(key)` runs Open (`open(code)` of `useTicketRoute`), Copy link (`copyTicketLink`), the edge moves (`useBacklogMoves.toEdge`) and `to:<group>` (`useBacklogMoves.moveToGroup`), after a tick so the menu has restored focus first, as `useSprintMenu` does.
- [x] `PlanningRowMenu.vue` mounts one `DropMenu` (`role="menuitem"` so it is an actions menu, `keep-open` false) with those items, and registers its `show`. `PlanningView` mounts it once. `PlanningRow` wires the ⋯ button's press, the container's `contextmenu` (right click at the pointer) and the row button's Menu key and Shift+F10 through `useContextMenu(menu, anchor)`, with the ⋯ button as the anchor and the row button as the opener for the keys.
- [x] After a pick that moves a ticket, focus goes to that ticket's row button in its new place (`useBacklogMoves` does it, see 2.5). After Open the drawer takes it and returns it to the row on close (DEV-0052).
- [x] Tests: items for a writer on an active sprint's row, with the right current tick and the Active badge; Backlog left out for a done ticket; a reader's and a closed row's two items; the top item disabled for the first of its column in the group and the bottom item for the last; `pick` for each key calls the matching function with the code; `showFor` opens the registered menu for that code.

### Task 2.5: `useBacklogMoves` core, menu moves, and the writes

**Files:** `web/src/composables/useBacklogMoves.js`, `web/src/composables/useTicketWrites.js`, `web/tests/useBacklogMoves.test.js`, `web/tests/useTicketWrites.test.js`.

- [x] `useTicketWrites.move` takes a fifth parameter `said`: when it is the empty string no toast is made, when it is undefined the current wording is kept. Existing callers are unchanged.
- [x] `useBacklogMoves()` returns `moveToGroup(code, group, place = null)`, `reorder(code, neighbor, up)`, `toEdge(code, edge)` and, in phase 4, `onMoveKey`. In this phase it builds the first three.
- [x] `moveToGroup(code, group, place)`: `place` is `null` or `{ after, before }` (a neighbor of the same column in the target). It refuses (announce and a warning toast, no request) a closed target and a done ticket sent to the Backlog ("DEV-0058 is done and cannot go to the backlog"), and does nothing when the target is the ticket's group and there is no place. It works out the toast and announcement words from `tallyAfter` and the active sprint's new points total (Added, Removed or Moved wording from the spec). It calls `saveEdit(code, { sprint: group.code or '' }, hash, said)` where `hash` is the board's hash for the ticket. On `{ conflict }` it fetches the ticket with `getTicket`, settles the card with the fresh ticket (as the conflict path of the drawer does), and toasts "DEV-0042 changed elsewhere. Its row is up to date; move it again." (a warning), announced. On `{ error }` the toast is already shown by `saveEdit`; it announces the reason. On `{ saved }` with a place it calls `move(code, column, dropPosition(lane(column), code, place), false, '')`; a failure of that call toasts the server's message. It announces the move and focuses the ticket's row button after `nextTick` (`preventScroll`).
- [x] `reorder(code, neighbor, up)` calls `move` with `dropPosition(lane(column), code, up ? { before: neighbor } : { after: neighbor })` and announces "DEV-0042 moved to position N of M in <column title> in <group name>". `toEdge(code, 'top' | 'bottom')` finds the first or last same-column ticket in the group and calls `reorder` against it; with none to move past it does nothing.
- [x] A read-only board: every function returns without a request when `canWrite` is false.
- [x] Tests (`useBacklogMoves.test.js`, with `useTicketWrites`, `useBoard` and the API module stubbed): a move to a planned sprint sends the sprint code and the board hash, changes the card's group at once, toasts "Moved DEV-0042 to SPRINT-0003", announces the receiving tally, and sends no reorder for a null place; a move to the Backlog sends an empty sprint; a move into the active sprint toasts "Added ... now N points"; a move out toasts "Removed ... now N points"; a done ticket to the Backlog sends nothing and announces why; a closed target sends nothing; with a place the order write follows the sprint write with `dropPosition(...)` and no second toast; a 409 puts the card back, fetches the ticket and toasts the conflict text; a refusal restores the card and announces the reason; the reorder failing after the sprint write keeps the new group and toasts; `toEdge` moves to the first and last place of the column in the group and does nothing at the edge; a reader's calls send nothing. `useTicketWrites.test.js` gains: `move` with `said` set to an empty string toasts nothing, and with a text toasts that text.

### Testing

- [x] **Unit** · `web/tests/useDropMenu.test.js` (submenu, separator, badge, phone back row, existing cases), `usePlanningGroups.test.js`, `usePlanningRows.test.js`, `usePlanningNavigation.test.js`, `usePlanningRowMenu.test.js`, `useBacklogMoves.test.js` and `useTicketWrites.test.js`.
- [x] **Feature** · N/A: no component test library; the menu, the submenu and the layout are driven in the Manual below.
- [x] **Verification** · Spec VP-2, VP-3 and VP-4. Tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-2, VP-3, VP-4)*
1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output.
2. Make the scratch project with the User Testing Guide Setup step 2, run `/tmp/diskette serve --port 7759` from `/tmp/planning-moves` in the foreground and open http://127.0.0.1:7759/planning.
3. Read the order of the active sprint's rows. Expect Todo tickets, then In progress, then Done, each in the order the board's lane shows. Open the board and compare.
4. Hover a row. Expect the ⋯ button to appear. Press Tab into the rows. Expect the roving row, then its ⋯ button, then the next focusable thing.
5. Press the ⋯ button of a Todo ticket. Expect Open, Move to sprint with a chevron, the top and bottom items, a line, Copy link. Press Right on Move to sprint. Expect a second panel beside the menu with the active sprint and its Active badge, the planned sprints, a line and Backlog, the ticket's own group ticked. Press Left, then Escape twice. Expect the submenu closed, then the menu closed with focus on the ⋯ button.
6. Right-click a row, press the Menu key on a focused row, and press Shift+F10. Expect the same menu each time.
7. Open Move to sprint on a Backlog row and pick SPRINT-0003. Expect the toast "Moved PLN-0009 to SPRINT-0003", the row in SPRINT-0003 inside its column's run, both headings' tallies changed, focus on the row, and the announcement text in the page's live region. In the second terminal run `/tmp/diskette show PLN-0009`. Expect SPRINT-0003.
8. Move a Backlog ticket into the active sprint from its menu. Expect "Added PLN-0010 to the active sprint SPRINT-0002, now N points" with no confirmation, and `/tmp/diskette sprint show SPRINT-0002` lists it under added with a time. Move it back to Backlog and expect "Removed PLN-0010 from the active sprint SPRINT-0002, now M points" and the ticket under removed.
9. Open the menu on a ticket in a Done column. Expect no Backlog in the submenu. Open the menu on a row of the closed sprint. Expect Open and Copy link only.
10. Choose Move to the top of its group on the second Todo ticket of a group. Expect it first among the Todo tickets, and the top item dimmed the next time. Check the order on the board.
11. Resize to 390 px wide. Expect the ⋯ button on every row, the menu as a bottom sheet, the submenu replacing it under the row "Move to sprint" with a back arrow, and the back row returning to the menu. Pick a sprint. Expect the move. No sideways scroll. Restore the window and stop the server with Ctrl+C.

## Phase 3: Drag and drop with the drop line and the would-be tallies (2 points)

### Task 3.1: Drag state and would-be tallies

**Files:** `web/src/composables/usePlanningDrag.js`, `web/src/components/planning/SprintGroup.vue`, `web/src/components/planning/BacklogGroup.vue`, `web/tests/usePlanningDrag.test.js`.

- [x] `usePlanningDrag()` returns shared reactive `drag` (`null`, or `{ code, from, to }` with group codes), `begin(code, from)`, `over(to)`, `end()`, and `shownTally(group, rows)`. `shownTally` returns `{ text, would }`: the group's normal tally, or while a drag is active and the group is `from` or `to` (and they differ) the `tallyAfter` text with `would` true.
- [x] The two group components show `shownTally(...)` text in their tally slot and add the `dk-planning-would` class (accent color, semibold, as the mockup's `.sp-would`) when `would` is true.
- [x] Tests: no drag shows the normal tally; a drag from A to B shows A minus the ticket and B plus it, both marked; `to` equal to `from` changes nothing; `end` clears it; a ticket with no points changes the count and not the points.

### Task 3.2: SortableJS on the group lists, with the drop line

**Files:** `web/src/composables/usePlanningSortable.js`, `web/src/components/planning/PlanningRows.vue`, `web/src/components/planning/PlanningRow.vue`, `web/tests/usePlanningSortable.test.js`.

- [x] Start with a spike in the browser: a Sortable list with `forceFallback`, a ghost class styled as a line and an `onMove` that returns false outside a run, confirming the line snaps. Record the result in the task notes; the rest assumes it works.
- [x] `usePlanningSortable(list, group)` creates a Sortable on a group's `ul` when the group is an open or planned sprint or the Backlog and the group is expanded (the page's rows component passes `draggable`), with: group name `diskette-planning`, no `put` refusal, so the Backlog list takes a ticket in a resolved column like any other, `draggable` on the `li` of a row (not the empty text), `handle` unset (the whole row drags, as on the board, and the row's ⋯ button is excluded with `filter`), `forceFallback` true, `ghostClass` the drop line class, `chosenClass` and `dragClass` for the lifted row and `fallbackClass`, `animation` 150 (0 when `prefers-reduced-motion`), `delay` 150 with `delayOnTouchOnly`, `emptyInsertThreshold` 24, `disabled` when `canWrite` is false (watched), `onStart` (`hold` and `usePlanningDrag.begin`), `onMove`, `onEnd`.
- [x] `onMove(evt)`: reads the target group's code from the list, calls `usePlanningDrag.over`, and returns false when the related row is outside the contiguous run of rows of the dragged ticket's column in the target (so the ghost, the drop line, stays at the nearest place inside the run). A target with no row of that column gets the line at that column's place, which is before the first row of a later column or at the end.
- [x] `onEnd(evt)`: finds the dragged ticket, the target group from the list's group code, the same-column neighbors `after` and `before` among the target's rows (skipping the dragged element), puts the dragged element back where Vue rendered it (as `useLaneSortable.drop` does), ends the drag state, and calls `moveToGroup(code, group, { after, before })` for a different group, or `reorder` for the same group when its place changed (nothing when it did not). Then `release` after the save is answered, in a `finally`.
- [x] Styles: the line is a 2 px accent border with an 8 px dot at the left end, the ghost row's content hidden and its height 0, with margin 0 8 px and a bottom margin of -2 px so the line adds no height to its list; the dragged row's `li` is copied on drag start into a faded `dk-planning-origin` item at its original place (opacity 0.4, `aria-hidden`, inert, no `data-code`), removed on drop and when the Sortable is destroyed mid drag, so a list never shrinks when a drag starts (the last row of a list stays under the pointer); the lifted row is rotated 1.2 degrees, with an accent border, the `--surface` background and `--shadow-float`, and the source row (the dragged ticket's original place) at 40 percent opacity, matching `.sp-drop`, `.sp-lift` and `.sp-row.source` in the mockup. The lines use `--accent`, which is at least 3:1 in both themes (the test of VP-11 measures it).
- [x] `PlanningRows` creates the Sortable for its list and renders the empty text as a non-draggable item, "No tickets. Drag tickets here." for a writer when the group takes drops, otherwise the group's plain text. The empty Backlog says "No tickets.". `SprintGroup`'s empty text becomes "No tickets." for a reader (the "in this sprint" wording is removed).
- [x] Tests: the options passed to Sortable (group name, `forceFallback`, `delayOnTouchOnly`, `disabled` follows `canWrite`, no list for a closed sprint); a done ticket and an open one are both accepted into the Backlog list; `onMove` returns false for a related row outside the run and true inside it, and calls `over` with the target's code; `onEnd` into a different group (the Backlog included, for a done ticket) calls `moveToGroup` with the neighbors of the same column, into the same group with a new place calls `reorder`, with an unchanged place calls nothing, puts the element back, ends the drag and releases the live updates after the save; a drag that ends with an error still releases; the empty list texts for a writer and a reader.

### Task 3.3: Drops into empty and collapsed groups, and the conflict while dragging

**Files:** `web/src/composables/usePlanningSortable.js`, `web/src/composables/useBacklogMoves.js`, `web/tests/usePlanningSortable.test.js`, `web/tests/useBacklogMoves.test.js`.

- [x] A drop into an empty group has no neighbor, so `moveToGroup` sends the sprint write only. A collapsed group has no list, so it takes no drop (there is nothing to test beyond its absence in the DOM, which the group component tests state).
- [x] The hold on live updates covers the whole drag and the save, so a change on disk during a drag reaches the page after the drop, and the 409 path of `moveToGroup` (already built in 2.5) runs: the card returns and the toast shows. Add the case that the fresh ticket's points and column show on its row after the conflict.
- [x] Tests: a drop into an empty group sends only the sprint write and no order write; a conflict while dragging puts the card back to its group, fetches the ticket, shows its new points on the card, toasts the conflict text and still releases; a second attempt after the conflict uses the new hash and works.

### Testing

- [x] **Unit** · `web/tests/usePlanningDrag.test.js`, `usePlanningSortable.test.js`, `useBacklogMoves.test.js` (the conflict case) and the group tests for the would-be class.
- [x] **Feature** · N/A: no component test library; the drag, the line and the lifted row are driven in the Manual below.
- [x] **Verification** · Spec VP-5, VP-6 and VP-10. Tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-5, VP-6, VP-10)*
1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output. Serve the scratch project on port 7759 from `/tmp/planning-moves` in the foreground and open the Planning page.
2. Press and drag a Todo row from the Backlog over SPRINT-0003. Expect the lifted row, a 2 px accent line with a dot inside SPRINT-0003's Todo run, the Backlog heading's tally in accent with one ticket and its points fewer, and SPRINT-0003's tally in accent with one more. Expect the dragged row to stay at its place, faded, and no list to change height. Drag the last row of SPRINT-0003 and move the pointer down over the Backlog rows. Expect the line to follow. Move the pointer over a Done row and over the closed sprint. Expect the line to stay inside the Todo run and the closed sprint to show no line.
3. Drop it. Expect the row in SPRINT-0003 in its Todo run, both tallies as they were shown without the accent, the toast "Moved ... to SPRINT-0003", and in the second terminal `/tmp/diskette show <code>` reports SPRINT-0003.
4. Drag a Done ticket over the Backlog. Expect the line and a drop that runs the same move as the menu. Until Task 4.2 is built `moveToGroup` still refuses it with "is done and cannot go to the backlog" and the row goes back; Phase 4's Manual checks the move and its Undo. Drag a row onto the empty planned sprint SPRINT-0004 (it reads "No tickets. Drag tickets here."). Expect the move. Collapse a group and drag over it. Expect no drop.
5. Drag a Todo row within its group to another place among the Todo rows, and try to drag it past an In progress row. Expect the line to stay inside the Todo run. Drop it. Expect the toast "Moved <code> within todo". Reload. Expect the order kept, and the board's Todo lane in the same order.
6. Start dragging a ticket and hold. In the second terminal run `/tmp/diskette edit <code> --points 2`. Drop the ticket on another group. Expect the row back in its first group, its points badge showing 2, and the toast "<code> changed elsewhere. Its row is up to date; move it again.". Drag it again. Expect it moves.
7. Stop the server with Ctrl+C.

## Phase 4: Keyboard moves, announcements, live updates and the read-only board (1 point)

### Task 4.1: Alt+Up and Alt+Down

**Files:** `web/src/composables/useBacklogMoves.js`, `web/src/composables/usePlanningNavigation.js`, `web/src/composables/useShortcutTable.js`, `web/src/components/planning/PlanningView.vue`, `web/tests/useBacklogMoves.test.js`, `web/tests/useShortcutTable.test.js`, `web/tests/usePlanningNavigation.test.js`.

- [x] `onMoveKey(e)` (the page binds it on its root keydown beside `usePlanningNavigation.onKeydown`): acts only when the target is a row button (`[data-row]`), `canWrite` is true, Alt is held with no Ctrl, Cmd or Shift, and the key is Up or Down. It prevents the default, finds the ticket's group and its column's rows in it, and: when the ticket has a neighbor of its own column in that direction, calls `reorder`; when it is the first row of its group (Up) or the last (Down) and a previous or next group exists in `groupsInOrder()` (skipping collapsed groups), calls `moveToGroup` with a place that is the end of its column's run in the previous group (`after` the last same-column ticket) or the start of its column's run in the next group (`before` the first same-column ticket), or no place when the target has none of that column; otherwise announces the edge ("DEV-0035 is first among In progress tickets in SPRINT-0003", or "... is the first ticket" in the first group, and the matching last wording), sending nothing. After a successful move it focuses the row button after `nextTick`.
- [x] `usePlanningNavigation.onKeydown` keeps ignoring Alt, so the two handlers do not both run.
- [x] `useShortcutTable`'s `planning` group gains the row `{ keys: ['Alt', '↑', '↓'], label: 'Move the focused ticket', write: true }` with no `action` and no `key`, so it is listed in the modal and left out for a reader. `findRow` and the sequence logic are unchanged.
- [x] Tests: Alt+Down on a ticket with a same-column neighbor reorders with the lane position after that neighbor and announces its position; Alt+Up at the top of its column but not of the group announces the edge and sends nothing; the first row of a group moves into the previous group after that group's last ticket of the same column (or with no place when it has none), the last row into the next group before its first ticket of that column; a collapsed group and a closed sprint are skipped; the first row of the first group and the last row of the last group announce the edge; a key with Shift, Ctrl or Cmd, a target that is not a row button, or a reader does nothing; after a move the row button has focus; the shortcut table lists the new row for a writer and not for a reader.

### Task 4.2: A toast action, and done tickets to the Backlog with Undo

**Files:** `web/src/composables/useToast.js`, `web/src/components/controls/Toaster.vue`, `web/src/composables/useTicketWrites.js`, `web/src/composables/useBacklogMoves.js`, `web/src/composables/usePlanningRowMenu.js`, `web/tests/useToast.test.js`, `web/tests/useTicketWrites.test.js`, `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningRowMenu.test.js`.

- [x] `useToast`: `toast(message, kind, options)` takes an optional third argument `{ action: { label, run } }`, and two-argument calls are unchanged. A toast with an action stays 8 seconds and others keep 2.6 seconds. The leave timer pauses while the pointer is over the toast or focus is inside it and starts again when both have ended. The returned object gains the pause, resume and dismiss functions the toaster calls.
- [x] `Toaster.vue` draws a toast's action as a small ghost button after the message (Gesso `ghost sm`), in the accent color with weight 600, named by its label and reached by Tab. Pressing it runs the action and dismisses the toast. Pointer and focus handlers are method references, styles are in the component's scoped block with whole-word class names, and the colors use the existing tokens so both themes work. The mockup's overlay "Done ticket to the backlog" is the reference.
- [x] `useTicketWrites.saveEdit` takes an optional fifth argument, a toast action, which it hands to `toast` with `said` on success. Existing callers are unchanged.
- [x] `useBacklogMoves.moveToGroup` stops refusing a done ticket sent to the Backlog. For that move the toast is "Moved DEV-0058 to the backlog. Done tickets are not listed there." with an Undo action and the announcement is "DEV-0058 moved to the backlog. Done tickets are not listed there. Undo is in the notification." The Undo action remembers the source group and sends the sprint write back to it with the ticket's new hash from the board (through `saveEdit`), announces the return, and on `{ conflict }` runs the existing conflict path (fetch, settle, the conflict toast). The same path serves the menu, the drop and the Alt keys.
- [x] `usePlanningRowMenu.items` lists Backlog in the submenu of a done ticket as for any other, and its `pick` needs no new branch.
- [x] `toEdge` gives the move its own toast text: "Moved DEV-0042 to the top of SPRINT-0003" or "Moved DEV-0042 to the bottom of the backlog" (the group's name as the page shows it, the active sprint by its code), replacing the raw column wording "Moved DEV-0042 within backlog" that Phase 2 left. A reorder by drag or Alt key keeps its current toast.
- [x] Tests: `toast` with an action stays 8 seconds and without one 2.6; the timer waits on pointer and focus and resumes on leave; the action runs and dismisses the toast; a two-argument call behaves as before; `saveEdit` hands the action to `toast`; a done ticket to the Backlog sends an empty sprint, toasts the done wording with an Undo action and announces the Undo wording, from the menu, the drop and the key; the row leaves the group's rows and the source tally drops; running Undo sends the source sprint code with the new hash, and a 409 on Undo toasts the conflict text and settles the card; the submenu of a done ticket lists Backlog; `toEdge` toasts the top and bottom wording for a planned sprint, the active sprint and the Backlog.

### Task 4.3: Announcements, live updates and whole-project checks

**Files:** `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningGroups.test.js`, `web/src/composables/useBacklogMoves.js`.

- [x] Every path (menu, drag, key) announces through `useAnnounce` with the spec's wording: the receiving group's tally for a move between groups, the position for a reorder, the reason for a refusal. Add any missing announcement found in the tests below.
- [x] Live updates need no new code. Add tests that the groups recompute when the board's tickets or the sprints change (a ticket's sprint, points and column changed in the store move its row and the tallies), and that a reload requested while a drag is held runs once on release (the existing `useLiveUpdates` tests cover `hold` and `release`; extend only when a gap shows).
- [x] Whole-project checks: `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build`, then `cd .. && gofmt -l ./internal ./cmd && go vet ./... && go test ./...`, each passing. Spelling: add any new word to the cspell dictionary in `web/cspell.json`.
- [x] Tests: each of the three entry paths announces the expected text for a planned sprint, the Backlog and the active sprint; a store change to a ticket's sprint, points or column changes `rowsFor`, `tally` and the order; a read-only board sends no request from any path.

### Testing

- [x] **Unit** · `web/tests/useBacklogMoves.test.js`, `useShortcutTable.test.js`, `usePlanningNavigation.test.js`, `usePlanningGroups.test.js`, `useToast.test.js`, `useTicketWrites.test.js` and `usePlanningRowMenu.test.js`.
- [x] **Feature** · N/A: no component test library; the keys, the announcements, the Undo toast, the reader's page, the live changes and the layout are driven in the Manual below.
- [x] **Verification** · Spec VP-7, VP-8, VP-9, VP-11 and VP-12. Tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-7, VP-8, VP-9, VP-11, VP-12)*
1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output. Serve the scratch project on port 7759 and open the Planning page.
2. Focus the second Todo row of the active sprint and press Alt+Down. Expect it one place lower among the Todo rows, focus on it, the announcement "... moved to position N of M in Todo in SPRINT-0002", and on the board the same lane order. Press Alt+Up twice. Expect the second press to stop at the first Todo place with "is first among Todo tickets in SPRINT-0002" when other rows precede it, or to move into the previous group when it is the first row of the group.
3. Focus the last row of the active sprint and press Alt+Down. Expect it in SPRINT-0003 at the start of its column's run, focus on it, the announcement with SPRINT-0003's new tally, and the tallies updated. Focus the first row of the Backlog and press Alt+Up. Expect it at the end of its column's run in the last planned sprint.
4. Focus the last row of the Backlog and press Alt+Down. Expect nothing moves and the end is announced. Collapse SPRINT-0003 and press Alt+Down on the last row of the active sprint. Expect it to skip to the next shown group.
5. Press `?`. Expect "On the Planning page" listing Alt with the Up and Down arrows, "Move the focused ticket". Press Escape.
6. In the second terminal run `/tmp/diskette sprint add SPRINT-0003 <backlog code>`, `/tmp/diskette sprint remove <code>`, `/tmp/diskette edit <code> --points 8` and `/tmp/diskette move <code> done`. Expect each row to change group, points badge, column and tallies within a second with no reload. Start a drag, run another command and drop. Expect the page to show the change after the drop.
7. Check the drop line and the lifted row in both themes with the command palette's theme switch, and turn on reduced motion in the system settings. Expect the line readable against both backgrounds and no animation when reduced.
8. Use the menu with the keyboard only: Tab to a row's ⋯ button, Enter, Down to Move to sprint, Right, Down to a sprint, Enter. Expect the move, and focus on the row in its new group.
9. At 1440 px a row is one line with the handle on hover. At 390 px the rows wrap, the handle is gone, the ⋯ button shows, and there is no sideways scroll. Drag a row with a long press on a touch screen or the device toolbar's touch mode and expect the page still scrolls on a short touch.
10. Open the menu on a Done ticket in the active sprint and open Move to sprint. Expect Backlog in the list. Pick it. Expect the row gone from the page, the active sprint's tally lower, the toast "Moved <code> to the backlog. Done tickets are not listed there." with an Undo button, and `/tmp/diskette show <code>` reporting no sprint. Press Tab until Undo has focus and press Enter. Expect the ticket back in its sprint with its row and the tally restored, the toast gone, and `show` reporting the sprint again.
11. Move a Done ticket to the Backlog again, by dragging it onto the Backlog group this time, and leave the pointer over the toast for 10 seconds. Expect it to stay, then to leave about 8 seconds after the pointer moves away, while an ordinary toast leaves after about 3 seconds. Move another Done ticket the same way, and before pressing Undo run `/tmp/diskette edit <code> --points 2` in the second terminal. Press Undo and expect the conflict toast and the ticket still in the Backlog. Choose Move to the top of its group on a ticket in SPRINT-0003 and expect "Moved <code> to the top of SPRINT-0003". Choose Move to the bottom on a Backlog ticket and expect "Moved <code> to the bottom of the backlog".
12. Stop the server with Ctrl+C. Needs you: serve the project to another device as in the User Testing Guide step 21 and check the reader's page there.

## User Testing Guide

*Rehearsed 2026-11-02: driven end to end, 9 steps corrected.*
*Needs you: step 21 (a second device on the same network), or nothing if you skip the reader check.*

### Setup
1. Build the board and the binary (already run by the agent; run it again after any change): `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output.
2. Make the scratch project, a copy outside the repo. Never serve a real project for this check, and never port 7700. In a terminal run:

```bash
d=/tmp/diskette; rm -rf /tmp/planning-moves && mkdir /tmp/planning-moves && cd /tmp/planning-moves && git init -q
$d init --key PLN --name "Planning moves" && $d team add lioneil --name "Demo User" && $d whoami lioneil
$d sprint new "Warm up" --start 2026-10-19 --end 2026-11-01
$d new "Create the catalog" --points 3 --type task --column done --sprint SPRINT-0001
$d sprint start SPRINT-0001 && $d sprint complete SPRINT-0001
$d sprint new "Checkout polish" --goal "Ship the checkout flow." --start $(date +%F) --end $(date -d '+13 days' +%F)
$d sprint new "Cart fixes"
$d sprint new "Release prep"
$d new "Pay with a saved card" --points 5 --type feature --column todo --assignee lioneil --sprint SPRINT-0002
$d new "Fix the total rounding" --points 3 --type bug --priority High --column in-progress --sprint SPRINT-0002
$d new "Address form hints" --points 2 --type task --column done --sprint SPRINT-0002
$d new "Coupon field" --points 2 --type task --column todo --sprint SPRINT-0002
$d new "Empty cart message" --points 1 --type task --column todo --sprint SPRINT-0003
$d new "Cart icon badge" --points 2 --type task --column todo --sprint SPRINT-0003
$d new "Wishlist page" --type feature --column todo
$d new "Gift wrap option" --points 3 --type feature --column todo
$d new "Order history" --points 5 --type feature --column todo
$d new "Shipping estimate" --points 3 --type task --column in-progress
$d sprint start SPRINT-0002
```

3. In the same terminal, still in `/tmp/planning-moves`, run `/tmp/diskette serve --port 7759` and leave it running in the foreground. Open a second terminal for the CLI commands below and run them from `/tmp/planning-moves`. Open http://127.0.0.1:7759/planning in a browser. Use the tickets' real codes as the page shows them wherever a step says `<code>`.
4. Only you can do this: step 21 needs a second device on the same network.

### Walkthrough *(covers VP-1 to VP-12)*
1. In the second terminal run `/tmp/diskette list sprint=none`, `/tmp/diskette list sprint=none status=todo` and `/tmp/diskette list sprint=current`. Expect the Backlog tickets, the narrowed set and the active sprint's tickets. Run `curl -s 'http://127.0.0.1:7759/api/v1/tickets?q=sprint%3Dnone'` and expect the same codes as the first command. Run `/tmp/diskette list --help` and expect the sentence about `sprint=none`.
2. Read the active sprint's rows. Expect the Todo tickets, then In progress, then Done, in the order the board's lanes show. Hover a row and expect the ⋯ button.
3. Open a Backlog row's ⋯ menu and rest the pointer on Move to sprint. Expect the submenu beside the menu after a moment, with focus still on that item, and moving to Copy link to close it after a moment (moving diagonally into the submenu keeps it open). Then press Right on Move to sprint. Expect the submenu beside the menu (to the left if the window is narrow), the active sprint with its Active badge, SPRINT-0003, SPRINT-0004, a line and Backlog ticked. Press Left, then Escape, and expect the menu closed with focus on the ⋯ button.
4. Right-click a row, then press the Menu key and Shift+F10 on a focused row. Expect the same menu.
5. Pick SPRINT-0003 for a Backlog Todo ticket. Expect the toast "Moved <code> to SPRINT-0003", the row in SPRINT-0003, both tallies changed, focus on the row and the announcement in the page's live region. Run `/tmp/diskette show <code>` and expect SPRINT-0003.
6. Move a Backlog ticket into the active sprint from the menu. Expect "Added <code> to the active sprint SPRINT-0002, now N points" with no confirmation, and under `added` in `/tmp/diskette sprint show SPRINT-0002`. Move it to the Backlog and expect "Removed <code> from the active sprint SPRINT-0002, now M points" and the ticket under `removed`.
7. Open the menu on a Done ticket in the active sprint, open Move to sprint and expect Backlog listed. Pick it. Expect the row gone from the page, the active sprint's tally lower, the toast "Moved <code> to the backlog. Done tickets are not listed there." with an Undo button, and `/tmp/diskette show <code>` reporting no sprint. Press Tab until the Undo button has focus (about ten presses) and press Enter. Expect the ticket back in its sprint, the tally restored, the Undo toast replaced by "Moved <code> back to SPRINT-0002" and `/tmp/diskette show <code>` reporting SPRINT-0002 again. Open Closed sprints, expand the sprint, open the menu on its row and expect Open and Copy link only.
8. Drag a Backlog Todo row over SPRINT-0003. Expect the row to stay at its place in the Backlog, faded, the lifted row, the accent line with a dot inside the Todo run, and the Backlog and SPRINT-0003 tallies in accent showing the would-be totals. Drag over a Done row of the active sprint and expect the line to stay in the Todo run of SPRINT-0003, and over the closed sprint (opened and expanded) and expect no line inside it. Drop it on SPRINT-0003. Expect it in SPRINT-0003, plain tallies and `/tmp/diskette show <code>` reporting SPRINT-0003.
9. Drag a row onto the empty SPRINT-0004 (it reads "No tickets. Drag tickets here.") and expect the move. Drag a Done ticket over the Backlog and expect the line and the drop, then the same toast with Undo as in step 7, which you can press to put it back. Leave the pointer over a toast with Undo and expect it to stay while the pointer is there. Collapse SPRINT-0003 and drag a Backlog row over its heading. Expect no line inside the collapsed group, and after the drop the group's ticket count unchanged.
10. Drag a Todo row to another place among the Todo rows of its group and drop it. Reload. Expect the order kept and the same order in the board's Todo lane.
11. Start dragging a ticket and hold. In the second terminal run `/tmp/diskette edit <code> --points 2`. Drop the ticket on another group. Expect the row back where it was, the points badge showing 2 and the toast "<code> changed elsewhere. Its row is up to date; move it again.". Drag it again and expect the move.
12. Focus a row and press Alt+Down, then Alt+Up. Expect one place each time among the same column's rows, focus kept, and the announcement "... moved to position N of M in <column> in <sprint>". Press Alt+Up on the first row of the active sprint's group of a column that has other rows above and expect the edge announced.
13. Focus the last row of the active sprint and press Alt+Down. Expect it at the start of its column's run in SPRINT-0003 with the tally announced and focus on it. Focus the first row of the Backlog and press Alt+Up and expect it at the end of its column's run in the last planned sprint, SPRINT-0004. Focus the last Backlog row and press Alt+Down and expect nothing and the end announced.
14. Press `?` and expect "Alt, Up, Down: Move the focused ticket" under "On the Planning page". Press Escape.
15. In the second terminal run `/tmp/diskette sprint add SPRINT-0003 <backlog code>`, then `/tmp/diskette sprint remove <code>`, then `/tmp/diskette edit <code> --points 8`, then `/tmp/diskette move <code> done`. Expect each change in the page within a second with no reload; after the last one the row leaves the Backlog and its tally drops, because done tickets are not listed there. Run `/tmp/diskette move <code> todo` to bring it back. Start a drag, run one command, drop, and expect the change after the drop.
16. Use the menu with the keyboard only: Tab to a ⋯ button, Enter, Down to Move to sprint, Right, Down to a sprint, Enter. Expect the move and focus on the row in its new group.
17. Switch to the dark theme from the command palette (Ctrl+Shift+P, type `Theme: dark`, Enter) and check the line, the lifted row, the ⋯ button, the menu and the submenu are readable, then switch back with `Theme: light`. Turn on reduced motion in the system settings and drag again. Expect no animation.
18. Resize the window to 390 px wide. Expect rows on short wrapped lines, no handle, the ⋯ button on every row, the menu as a bottom sheet, the submenu replacing it under the back row "Move to sprint", the back row returning to the menu, and a pick moving the ticket. Expect no sideways scroll. Restore the window.
19. Stop the server with Ctrl+C. Run `/tmp/diskette list sprint=none` in `/tmp/planning-moves` and expect the tickets the Backlog group showed when you stopped, plus any Done ticket you left outside a sprint, which the Backlog does not list.
20. Run `/tmp/diskette check` in `/tmp/planning-moves` and expect no problems.
21. Needs you: from a phone or another computer on the same network, check the reader view. On the serving machine run `cd /tmp/planning-moves && /tmp/diskette serve --host 0.0.0.0 --port 7759`, note the network address it prints, and open `http://<that address>:7759/planning` on the other device. Expect every sprint, its tickets and the backlog, no drag handle, no drag, Alt+Up and Alt+Down doing nothing, a row menu holding only Open and Copy link, empty groups reading "No tickets.", and `?` listing no Alt row. Press Ctrl+C on the serving machine. Do not add `--http` or `--allow-writes`: either one lets the other device change tickets and the page then looks like the writer's.

### Cleanup
1. Stop any running server with Ctrl+C.
2. Remove the scratch project: `rm -rf /tmp/planning-moves`.
3. Remove the binary: `rm -f /tmp/diskette`.
