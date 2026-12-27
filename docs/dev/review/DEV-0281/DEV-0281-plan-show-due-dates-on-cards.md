# Show due dates on cards

**Goal:** a ticket's due date shows on its card, its Planning row and its table row, a late one in red, with a Due filter on the board and a `due=` term in the list query.

**Architecture:** `useToday` holds the browser's day and changes it at midnight. `useDueDate` turns a ticket into its words, color and state by one rule. `DueDate.vue` draws it in the three lists. The filter test and menus take a `due` key. In Go, `Query` gets `Dues`, `ParseQuery` checks the term, and `Index.List` filters.

**Tech stack:** Go and Vue 3. No new dependency.

## Global constraints

- The approved look is the mockup at `docs/dev/review/DEV-0281/progress/mockup/index.html`, with "On the top row, beside the points" and "Colored text".
- The strings are exactly: "Overdue, Dec 24", "Due today", "Due tomorrow", "Jan 15", "Due" (the menu, the column and the sort field), "Overdue" and "No due date" (menu options).
- Late means: the date is before today, the ticket has no resolved time, and its column is not one the project marks resolved.
- Dates compare as `YYYY-MM-DD` text. A due date of any other shape is never late and never due soon.
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes, in code comments too.
- `tdd: off`.
- The initial JavaScript stays under its 150 KB budget (149 KB before this work). When it goes over, load `SettingsModal.vue` with `defineAsyncComponent` only when it is first opened, and report it.

## Code grounding

- Modify: `internal/index/query.go`: `due` in `QueryKeys` and in `ParseQuery`, as `sprint` is. `none` becomes an empty value.
  - Tests: extend `internal/index/query_test.go`, since a wrong list misleads agents.
- Modify: `internal/index/index.go:82` `Query` and `List`: `Dues`, plus the day to compare with.
- Modify: `internal/domain/list.go` `Tickets`: sets the day from `s.Now`, as `stamp` uses it, in local time.
- Modify: `internal/cli/complete.go` `completeQuery`, `internal/cli/list.go` help, `internal/mcpserver/tools.go` `searchInput`.
- Create: `web/src/composables/useToday.js`: today as `YYYY-MM-DD`, module-level ref, one timer to the next midnight in a detached `effectScope`, checked again on `visibilitychange`. It takes over the private `today` of `useTicketFields.js`.
  - Reuse: `useDoneWindow.js` only computes a window from a time it is given.
- Create: `web/src/composables/useDueDate.js`: the rule and the words. `isResolved` comes from `useBoard.js`.
  - Tests: new `web/tests/useDueDate.test.js`, because the day rule is easy to get wrong by one.
- Create: `web/src/components/ticket/DueDate.vue`: molecule of `Flex` (`gap="x-small"`), `IconCalendar` and `VisuallyHidden`, colored through `makeColorProps` or the existing color handling of a sibling such as `PriorityMark.vue`.
  - Classes: `due-date`, searched in `web/src` first.
- Modify: `web/src/components/board/KanbanCard.vue`, `web/src/components/planning/PlanningRow.vue`, `web/src/components/tickets/TicketsTable.vue`.
- Modify: `web/src/composables/useTicketView.js` (`matchesFilters`), `useFilterMenus.js` (a `due` builder), `useBoardFilters.js`, `useBoardView.js`, `usePlanningView.js`, `useTicketsView.js` (keys, sort field, sort), `useTicketFields.js` (the shared rule).
  - Shared defaults: every caller of `matchesFilters` gets the day and the done test. `useFilterUrl.js` takes its keys from `DEFAULT_FILTERS`, so the address follows.
- Modify: `web/src/components/planning/PlanningToolbar.vue`: no gap between the menus.
- Modify: `docs/wiki/guide/commands.md`, `docs/wiki/guide/ai-agents-and-mcp.md`, and the guide's pages that list the filter menus.
- Storage: `due` joins the filters already saved under the existing `PREFERENCES` keys, and a saved view without it restores to an empty list.
- Icons: `IconCalendar.vue` exists.
- Layers: the API route passes its `q` to `ParseQuery` and needs no change.

## Confidence

- Untested when this was written: that the Planning toolbar fits on one line at 1440 px with the gap removed. The mockup, made of the board's own markup, fits.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-4 to AC-7, AC-17 | VP-1, VP-4 | Task 2, `web/tests/useDueDate.test.js` |
| US-2 | AC-2, AC-3, AC-7, AC-11, AC-18 | VP-1, VP-4 | Task 2, `web/tests/useDueDate.test.js` |
| US-3 | AC-8, AC-9, AC-17 | VP-1, VP-4 | Task 2 |
| US-4 | AC-12, AC-13 | VP-3 | Task 3 |
| US-5 | AC-14 to AC-16 | VP-3 | Task 1, `internal/index/query_test.go` |
| US-6 | AC-10 | VP-2 | Task 2 |

## Phase 1: due dates

### Task 1: the query term

**Kind:** core (decides which tickets a list returns)
**Breaking cases:** a ticket due today is not overdue (targets `<=` for `<`); a done ticket with a past date is not overdue, also when it was moved by hand and has no resolved time (targets a test of one of the two)

**Files:** `internal/index/query.go`, `internal/index/index.go`, `internal/domain/list.go`, `internal/cli/complete.go`, `internal/cli/list.go`, `internal/mcpserver/tools.go`, `internal/index/query_test.go`, `docs/wiki/guide/commands.md`, `docs/wiki/guide/ai-agents-and-mcp.md`

- [x] **Step 1:** `ParseQuery` reads `due=overdue`, `due=none` and a `YYYY-MM-DD` date into `Query.Dues`. Any other value fails with `fail.Validation`:

  ```
  error: due "late" is not overdue, none or a YYYY-MM-DD date
  ```
- [x] **Step 2:** `List` matches any of the values. Overdue compares with the day `Tickets` sets, and leaves out resolved tickets, resolved columns and dates of another shape.
- [x] **Step 3:** Completion, the help text and the MCP schema name the term: "due=overdue the tickets past their due date and due=none the ones with no due date". The wiki's command page repeats the help text.
- [x] **Step 4:** Test the parse and the overdue list, then commit: `feat: list tickets by due date`.

### Task 2: the date in the lists

**Kind:** core for `useDueDate`, peripheral for the rest
**Breaking cases:** the day after December 31 is tomorrow (targets arithmetic on the text); a daylight saving change does not skip a day (targets adding 24 hours)

**Files:** the components, `useToday.js`, `useDueDate.js`, `useTicketFields.js` and `web/tests/useDueDate.test.js`

**Interfaces:**

```
useToday() -> { today: Ref<string> }
useDueDate() -> {
  isOverdue(ticket): boolean,
  dueOf(ticket): { text: string, title: string, spoken: string, color: 'error' | 'warning' | 'default' } | null,
}
<DueDate :ticket="ticket" />
```

- [x] **Step 1:** Write `useToday`, `useDueDate` and `DueDate.vue`. The tooltip is "Due Dec 24, 2026".
- [x] **Step 2:** The card: the date and the points are one group at the end of the top row. A ticket with no points still shows its date at the end.
- [x] **Step 3:** The Planning row: the date is inside the summary after the labels, and does not shrink, so the title and the labels give way. Under 560 px it is on the last line between the column and the labels.
- [x] **Step 4:** The table: a Due column of 116 px after Sprint, with no icon, and these widths: Type 100, Column 116, Priority 104, Assignee 124, Sprint 108. On a phone it follows the priority, with its icon.
- [x] **Step 5:** The drawer's field uses `isOverdue`.
- [x] **Step 6:** Test, then commit: `feat: show due dates on cards, planning rows and the tickets table`.

### Task 3: the filter

**Kind:** peripheral
**Breaking cases:** a chosen date no ticket has any more is still offered (targets a menu built from the tickets only); a saved view from before this change still restores (targets a missing key)

**Files:** the view composables, `PlanningToolbar.vue`, their existing tests where a list of keys changed, and the guide's filter pages

- [x] **Step 1:** Add the `due` key, the menu and the match. The menu's dates read "Dec 24, 2026". It has no search field.
- [x] **Step 2:** Make `due` sortable on the Tickets page, tickets with no date ordered as tickets with no sprint are.
- [x] **Step 3:** Remove the gap between the Planning menus.
- [x] **Step 4:** Commit: `feat: filter the board by due date`.

### Testing

- [x] **Unit** · `internal/index/query_test.go` and `web/tests/useDueDate.test.js`. The full suites run after the sign-off.
- [x] **Feature** · N/A: the board's behavior is checked in Chrome, by the project's testing policy.
- [x] **Verification** · Spec VP-1 to VP-4.

##### Manual *(covers VP-1 to VP-4)*

The User Testing Guide's steps, run in Chrome on a scratch board, plus midnight with a moved clock, a typed date, the four themes and the row at every width from 1440 px to 390 px.

## User Testing Guide

*Rehearsed 2026-12-27: driven once, 2 steps corrected and re-driven.*

*Needs you: Setup step 2 (start the board).*

### Setup

1. Make the scratch project, with dates counted from today:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/due/setup.sh
   ```

2. Start its board, and stop it with Ctrl+C when you finish:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/due/project
   XDG_CONFIG_HOME=../config /storage/development/lioneil/diskette/diskette serve --port 7793 --open
   ```

### Walkthrough *(covers VP-1, VP-3, VP-4)*

1. On the Board, expect "Overdue" with a date in red on `INK-0001`, "Due today" in amber on `INK-0002` and "Due tomorrow" in amber on `INK-0003`.
2. Expect a gray date on `INK-0004`, no date on `INK-0005`, and a gray date on `INK-0006`, which is in Done.
3. Open the Due menu and tick Overdue. Expect only `INK-0001`. Reload, and expect the same.
4. Untick Overdue and tick No due date. Expect only `INK-0005`. Press Clear.
5. Open Planning, and expect the same dates on the rows, with the toolbar on one line. `INK-0006` is done and has no row here.
6. Open Tickets, and press the Due heading. Expect the rows sorted by date.
7. Narrow the window to a phone's width, and expect the dates on all three pages with no sideways scroll.
8. In a second terminal, list the late tickets, and expect only `INK-0001`:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/due/project
   /storage/development/lioneil/diskette/diskette list due=overdue
   ```

### Cleanup

1. Stop the board with Ctrl+C.
2. Remove the scratch project, and keep the script that made it:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/due
   rm -r project config
   ```
