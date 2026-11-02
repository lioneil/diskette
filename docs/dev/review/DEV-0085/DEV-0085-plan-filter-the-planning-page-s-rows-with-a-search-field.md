# Filter the Planning page's rows with a search field

Ticket: DEV-0085. Spec: `DEV-0085-spec-filter-the-planning-page-s-rows-with-a-search-field.md` beside this file. Mockup, approved 2026-11-03: `progress/mockup/index.html` beside this file (open it with `file://`; its Filter and Header switches show the states).

The Planning page gets a filter field in a header bar shared with the board. Typing narrows each group's rows to the tickets whose code or title contain the text. Totals and planning order stay whole-group; a move made while filtered lands next to the shown row it was dropped beside.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit subjects. Use `feat(web): ...`, `refactor(web): ...` and `test(web): ...`.
- Comments and JSDoc are plain sentences in the style of the surrounding file, JSDoc 3 tags (`@typedef Props` with `@type`, `@param`, `@returns`, `@type` on refs), with no em dash, no en dash and no negative parallelism. New CSS classes use whole words (`dk-page-header`, never `dk-ph`).
- Exact strings: field label "Filter tickets", placeholder "Filter by code or title"; heading count "3 of 10 match"; empty group while filtering "No tickets match"; announcements "3 tickets match", "1 ticket matches", "No tickets match"; Keyboard shortcuts rows "Filter the board or the Planning page" ("/") and "Clear the board or Planning page filter" (Esc).
- Sizes: the header bar 55px minimum height, `var(--surface)` background, 1px `var(--border)` bottom border, padding 8px 22px (10px 14px at 760px and below); the `h1` 22px (`var(--fs-title-sm)` at 760px and below); container column 880px maximum with 22px side padding (16px at 760px and below), the same as `.dk-planning-page`; field and Plan a sprint both 32px tall above 760px; the field 36px tall with 16px text at 760px and below.
- The filter text is a module-level ref, separate from the board's `text` in `useBoardView.js`.
- The server, the CLI, MCP and the API are unchanged.

## Code grounding

- Create: `web/src/ticketText.js`: `matchesText(ticket, query)`, moved from `web/src/composables/useBoardView.js:18-21`.
- Modify: `web/src/composables/useBoardView.js:18-21`: import `matchesText` from `@/ticketText.js` in place of its own copy.
- Create: `web/src/composables/usePlanningFilter.js`: the text, `isFiltering`, `shownRowsFor`, `matchText`, `placeAmongShown`, and the announcement.
- Modify: `web/src/composables/usePlanningRows.js:21` (`shown`): build the row lists from `shownRowsFor`.
- Modify: `web/src/composables/useBacklogMoves.js:83-88` (`selectorAfterLeaving`) and `:215-231` (`onMoveKey`): step over shown rows and convert positions.
- Modify: `web/src/composables/usePlanningSortable.js:61-76` (`drop`): convert the drop's shown index.
- Create: `web/src/components/shells/PageHeader.vue`: the shared header bar.
- Modify: `web/src/components/board/BoardToolbar.vue`: render `PageHeader title="Board"`, keeping its count, tools and narrow-width rules.
- Modify: `web/src/components/planning/PlanningMainWindow.vue:43-52` (`.page-head`) and its styles: the sticky container header with the field and Plan a sprint; `scroll-padding-top` on `.dk-planning`.
- Modify: `web/src/components/planning/SprintGroup.vue` and `web/src/components/planning/BacklogGroup.vue`: shown rows, the match count after the tally, the empty text while filtering.
- Modify: `web/src/composables/useShortcutTable.js:17-18`: the "/" and Esc rows.
- Test: `web/tests/ticketText.test.js` (new), `web/tests/usePlanningFilter.test.js` (new), `web/tests/PageHeader.test.js` (new), `web/tests/usePlanningRows.test.js`, `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningSortable.test.js`, `web/tests/useShortcutTable.test.js`; the `useBoardView*.test.js` files pass unchanged.

## Confidence

- High. `rowsFor` (`web/src/composables/usePlanningGroups.js:83`) stays the whole group, so tallies (`usePlanningDrag.shownTally`), `tallyAfter`, `completion` and `plannedRanks` (`web/src/composables/useTicketWrites.js:80-88`) keep their meaning; only what is drawn, navigated and dropped onto changes. The server's `position` is a 0-based place in the whole group after the move (`useBacklogMoves.place`, `:180-196`), which `placeAmongShown` produces. Rejected: filtering inside `rowsFor` (every total would count matches only) and hiding rows with CSS (SortableJS would count hidden rows in a drop's index).
- `SearchInput` (`web/src/components/controls/SearchInput.vue`) already gives "/", the clear button and Escape-to-clear through `useSearchShortcut` and `useSearchInput`; it passes extra attributes such as `disabled` to the input. `useSearchInput.onKeydown` (`web/src/composables/useSearchInput.js:22-26`) leaves Escape alone when the field is empty, so the Planning page adds the blur for that case.
- Untested at plan time: whether `position: sticky` on a child of the `.dk-planning` scroller needs the scroller's `overflow-x: hidden` changed; the browser check in the last task settles it.

## Phase 1: Filter the Planning page (3 points)

### Task 1.1: The match rule and `usePlanningFilter`

**Files:**
- Create: `web/src/ticketText.js`, `web/src/composables/usePlanningFilter.js`
- Modify: `web/src/composables/useBoardView.js:18-21`
- Test: `web/tests/ticketText.test.js`, `web/tests/usePlanningFilter.test.js`

**Interfaces:**
- Consumes: `usePlanningGroups()` returning `{ active, planned, closed, backlog, rowsFor, groupsInOrder, ... }`, with `rowsFor(group: { code: string }) => object[]` the whole group's rows in planning order; `usePlanningCollapse()` returning `{ closedOpen }`; `useAnnounce()` returning `{ announce(text: string) }`; `useFormat()` returning `{ count(n: number, noun: string) => string }` ("3 tickets", "1 ticket").
- Produces: `matchesText(ticket: { code?: string, title?: string }, query: string) => boolean`, with the query already trimmed and lowercased; `usePlanningFilter()` returning `{ text: Ref<string>, isFiltering: ComputedRef<boolean>, shownRowsFor(group) => object[], matchText(group) => string, placeAmongShown(code: string, group, shownIndex: number) => number | null }`.

- [x] **Step 1: Write the failing tests.** `ticketText.test.js`: `matchesText` is true for an empty query; true for a part of the title or the code in any case once the caller lowercased the query (`matchesText({ code: 'PLN-0007', title: 'Cart icon badge' }, 'cart')` and `'pln-0007'`); false for `'zzz'`; a missing title still matches by code. `usePlanningFilter.test.js`, loading fresh modules with `vi.resetModules()` and seeding `useMeta`, `useSprints` and `useBoard` the way `web/tests/usePlanningRows.test.js` does, with the active sprint SPRINT-0003 holding PLN-0002 "Pay with a saved card", PLN-0007 "Cart icon badge", PLN-0005 "Coupon field", PLN-0006 "Empty cart message", PLN-0003 "Fix the total rounding" in that order, and a Backlog of PLN-0008 "Wishlist page", PLN-0010 "Order history":
  - `isFiltering` is false for `''` and `'   '`, true for `'cart'`.
  - With text `'  CART '`, `shownRowsFor(SPRINT-0003)` lists PLN-0007, PLN-0006; `shownRowsFor(backlog)` is empty; `matchText(SPRINT-0003)` is `'2 of 5 match'`; `matchText(backlog)` is `'0 of 2 match'`.
  - With text `''`, `shownRowsFor(group)` equals `rowsFor(group)` and `placeAmongShown(code, group, i)` returns `i`.
  - `placeAmongShown` with text `'cart'` in SPRINT-0003 (whole order PLN-0002, PLN-0007, PLN-0005, PLN-0006, PLN-0003; shown PLN-0007, PLN-0006): PLN-0006 at shown index 0 gives 1 (before PLN-0007, after the hidden PLN-0002); PLN-0007 at shown index 1 gives 3 (directly after PLN-0006, ahead of the hidden PLN-0003); a Backlog ticket PLN-0008 entering SPRINT-0003 at shown index 2 gives 4 (after PLN-0006); at shown index 0 it gives 1.
  - `placeAmongShown('PLN-0002', backlog, 0)` with text `'cart'` returns `null`, since the Backlog shows no other row.
  - With fake timers: setting the text to `'cart'` announces nothing before 500ms and `'2 tickets match'` at 500ms; `'wishlist'` announces `'1 ticket matches'`; `'zzz'` announces `'No tickets match'`; typing again within 500ms restarts the wait, so only the last text is announced; setting `''` announces nothing. A collapsed group's matches count; a closed sprint's rows count only while `closedOpen` is true.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/ticketText.test.js tests/usePlanningFilter.test.js` fails: the modules do not exist.
- [x] **Step 3: Implement.** Move `matchesText` to `web/src/ticketText.js` as an export with its comment, and import it in `useBoardView.js`. Write `usePlanningFilter.js` with a module-level `text = ref('')` and the members above. `placeAmongShown` follows this rule exactly:

```js
// others: the shown rows without code; whole: the group's rows without code.
if (!isFiltering.value) return shownIndex;
if (others.length === 0) return null;
const anchor = shownIndex > 0 ? others[Math.min(shownIndex, others.length) - 1] : others[0];
const at = whole.findIndex((t) => t.code === anchor.code);
return shownIndex > 0 ? at + 1 : at;
```

  The announcement is one module-level `watch` on the text, made once on first use, with a 500ms timer that is cleared on each change; it counts `shownRowsFor` over `groupsInOrder()` plus the closed sprints while `closedOpen` is true, and says nothing when the trimmed text is empty. Its words are `count(n, 'ticket') + ' match'` for more than one, `'1 ticket matches'` for one, `'No tickets match'` for none.
- [x] **Step 4: Run them, watch them pass.** Same command, then `npx vitest run tests/useBoardView` to show the board's filter is unchanged.
- [x] **Step 5: Commit.** `git add -A web && git commit -m "feat(web): filter the planning rows by code or title"`.

### Task 1.2: Navigation and moves over the shown rows

**Files:**
- Modify: `web/src/composables/usePlanningRows.js:21`, `web/src/composables/useBacklogMoves.js:83-88` and `:215-231`, `web/src/composables/usePlanningSortable.js:61-76`
- Test: `web/tests/usePlanningRows.test.js`, `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningSortable.test.js`

**Interfaces:**
- Consumes: `usePlanningFilter()` returning `{ text: Ref<string>, isFiltering: ComputedRef<boolean>, shownRowsFor(group) => object[], placeAmongShown(code: string, group, shownIndex: number) => number | null }`; `useBacklogMoves()` returning `{ reorder(code, position, said?, { animate }?), moveToGroup(code, group, position?, { animate }?) }`, where `position` is the 0-based place in the whole group after the move and `null` means no position.
- Produces: no new exports; the three composables keep their return values.

- [x] **Step 1: Write the failing tests.** Each file seeds the filter text through `usePlanningFilter().text.value = 'cart'` after loading fresh modules, with the SPRINT-0003 rows PLN-0002, PLN-0007, PLN-0005, PLN-0006, PLN-0003 and a Backlog of PLN-0008, PLN-0010:
  - `usePlanningRows.test.js`: "steps over the rows the filter hides": `stepFrom('main', 'PLN-0007', 'ArrowDown')` is `'PLN-0006'`; Home gives `'PLN-0007'`; `isTabbable('main', 'PLN-0007')` is true and `isTabbable('main', 'PLN-0002')` is false.
  - `useBacklogMoves.test.js`: "moves a row past the rows the filter hides with Alt and Up": Alt+ArrowUp on PLN-0006 sends an edit with `position: 1`. "moves a row after the next shown row with Alt and Down": Alt+ArrowDown on PLN-0007 sends `position: 3` (after PLN-0006 in the whole group without PLN-0007: PLN-0002, PLN-0005, PLN-0006, PLN-0003). "leaves the group from its last shown row": Alt+ArrowDown on PLN-0006 moves it to the Backlog at position 0. "focuses the next shown row when a ticket leaves": after a done ticket sent to the Backlog from between hidden rows, focus goes to the next shown row's `[data-row]`, else the previous shown row, else the chevron.
  - `usePlanningSortable.test.js`: "places a drop among the shown rows in the whole group": a drop of PLN-0006 at index 0 of a list holding PLN-0007 and PLN-0006 calls `reorder('PLN-0006', 1)`. "makes no write for a drop back in place under a filter": a drop of PLN-0006 at index 1 of that list calls nothing. "sends no position into a group that shows no other row": a drop of PLN-0007 into the Backlog list showing no row calls `moveToGroup('PLN-0007', backlog, null)`.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/usePlanningRows.test.js tests/useBacklogMoves.test.js tests/usePlanningSortable.test.js`: the new cases fail.
- [x] **Step 3: Implement.** In `usePlanningRows`, the `shown` helper maps groups through `shownRowsFor`. In `useBacklogMoves`, `selectorAfterLeaving` reads `shownRowsFor(group)`; `onMoveKey` finds `at` among `shownRowsFor(from)`, and when a shown neighbour exists calls `reorder(code, placeAmongShown(code, from, at ± 1), undefined, { animate: true })`; the step into a neighbouring group keeps today's whole-group positions (`rowsFor(target).length` going up, `0` going down). In `usePlanningSortable.drop`, the index among `rowsOf(e.to)` is a shown index: within a group, convert it with `placeAmongShown(code, group, position)` and return when it equals the row's index in `rowsFor(group)`; into another group, pass `placeAmongShown(code, group, position)` (which is `null` when the group shows no other row) in place of `rows.length > 1 ? position : null`. Unfiltered, both paths behave exactly as today, which the existing tests prove.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS, existing cases included.
- [x] **Step 5: Commit.** `git add -A web && git commit -m "feat(web): move planning rows among the rows a filter shows"`.

### Task 1.3: `PageHeader`, used by the board

**Files:**
- Create: `web/src/components/shells/PageHeader.vue`
- Modify: `web/src/components/board/BoardToolbar.vue`
- Test: `web/tests/PageHeader.test.js`

**Interfaces:**
- Produces: `<PageHeader title="Board" width="full" :sticky="false">` with a default slot after the `h1`. Props: `title: String` (required), `width: 'full' | 'container'` (default `'full'`), `sticky: Boolean` (default `false`). It renders `<header class="dk-page-header">` with the classes `dk-page-header-container` and `dk-page-header-sticky` when those apply, an inner `div.dk-page-header-row`, the `h1`, and the slot.

- [x] **Step 1: Write the failing test.** `PageHeader.test.js` with `@vue/test-utils` `mount`: renders the title in an `h1` and the slot after it; has neither modifier class by default; `width: 'container'` adds `dk-page-header-container`; `sticky: true` adds `dk-page-header-sticky`.
- [x] **Step 2: Run it, watch it fail.** `cd web && npx vitest run tests/PageHeader.test.js`: the component does not exist.
- [x] **Step 3: Implement.** Move the bar's own rules from `BoardToolbar.vue`'s `.dk-head` and `.dk-head h1` (background, border, 55px min height, padding, row layout with `gap: 8px 12px`, the h1 type, and their 760px variants) into `PageHeader.vue` under `.dk-page-header` and `.dk-page-header-row`. In container mode the row is `max-width: 880px; margin: 0 auto; padding: 0 22px; box-sizing: border-box` (16px side padding at 760px and below) and the header's own side padding is 0. Sticky is `position: sticky; top: 0; z-index: 3` (above the rows, below the drawer's scrim at `z-index: 2` inside the overlays root and every menu and dialog, which are teleported). `BoardToolbar.vue` renders `<PageHeader title="Board">` holding its count and tools; its board-only rules (`.dk-head-count`, `.dk-tools`, `.dk-filterbar`, `.dk-filters`, the `dk-main` 940px container rule's wrap with `.dk-tools { display: contents }`) stay in `BoardToolbar.vue`, reaching the header's row with `:deep()` where they must. Take a screenshot of the board header at 1440, 940 and 390px before the change, and compare after.
- [x] **Step 4: Run it, watch it pass.** Same command, then `npx vitest run` for the whole suite.
- [x] **Step 5: Commit.** `git add -A web && git commit -m "refactor(web): share the board's header bar as a page header"`.

### Task 1.4: The Planning header and group headings

**Files:**
- Modify: `web/src/components/planning/PlanningMainWindow.vue`, `web/src/components/planning/SprintGroup.vue`, `web/src/components/planning/BacklogGroup.vue`, `web/src/composables/useShortcutTable.js:17-18`
- Test: `web/tests/useShortcutTable.test.js`

**Interfaces:**
- Consumes: `usePlanningFilter()` returning `{ text, isFiltering, shownRowsFor(group), matchText(group) }`; `<PageHeader title width sticky>` with a default slot; `<SearchInput v-model clearable label placeholder>` which passes other attributes, such as `disabled` and `class`, to its input; `<PlanningRows :rows :empty ...>`.

- [x] **Step 1: Write the failing test.** In `useShortcutTable.test.js`, the board scope's "/" row label is `'Filter the board or the Planning page'` and its Esc row label is `'Clear the board or Planning page filter'`.
- [x] **Step 2: Run it, watch it fail.** `cd web && npx vitest run tests/useShortcutTable.test.js`.
- [x] **Step 3: Implement.**
  - `useShortcutTable.js`: the two labels.
  - `PlanningMainWindow.vue`: replace the `.page-head` block with `<PageHeader title="Planning" width="container" sticky>` as the first child of `.dk-planning`, before `.dk-planning-page`. In its slot, while `state` is `'loading'` or the groups are shown, `SearchInput v-model="text" clearable label="Filter tickets" placeholder="Filter by code or title"`, `:disabled="state === 'loading'"`, pushed right with `margin-left: auto`, then Plan a sprint for a writer at the Button's default small size with its N kbd. Above 760px the field (`flex: 0 1 240px`) and the button are both 32px tall; at 760px and below the field takes `flex: 1 1 100%` on its own line after the button (`order` puts it there), 36px tall with 16px input text, and the kbd hint is hidden as today. A `keydown` handler on the field blurs it when Escape arrives with the field already empty and the event not already handled (`!e.defaultPrevented`). `.dk-planning` gets `scroll-padding-top` equal to the bar's rendered height at each width (55px above 760px; measure the two-line height at 390px). Drop the `.dk-planning-page .page-head` rule.
  - `SprintGroup.vue` and `BacklogGroup.vue`: pass `shownRowsFor(group)` as `rows` and, while `isFiltering`, `empty="No tickets match"`. In the heading's sub line, after the tally span, a `span.dk-planning-match` holding `matchText(group)` while `isFiltering`, with a `· ` separator drawn by `::before` that is hidden at 760px and below, where the sub line wraps it onto its own line. The tally stays the whole group's.
- [x] **Step 4: Run it, watch it pass.** Same command, then the whole suite with `npx vitest run`.
- [x] **Step 5: Commit.** `git add -A web && git commit -m "feat(web): filter field in the planning header"`.

### Task 1.5: The whole check set and the browser

- [x] **Step 1: Checks.** `cd web && npx vitest run && npm run lint && npm run build`, then `cd .. && go test ./... && go build -o /tmp/diskette ./cmd/diskette`. All pass; the build reports its size against the 150 KB initial budget.
- [x] **Step 2: Browser.** Run the Manual below headless with Playwright (`playwright-core` from `/storage/development/codrasil/itinerarium/node_modules/playwright-core`), at 1440 and 390px, light and dark, and record the measured heights and edges.
- [x] **Step 3: Commit any fix** from the browser run with a `fix(web): ...` subject.

### Testing

- [x] **Unit** · `web/tests/ticketText.test.js`, `web/tests/usePlanningFilter.test.js`, `web/tests/PageHeader.test.js`, and the new cases in `web/tests/usePlanningRows.test.js`, `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningSortable.test.js`, `web/tests/useShortcutTable.test.js`.
- [x] **Feature** · the headless browser run of the Manual against the rebuilt binary, at 1440 and 390px.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5: tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Copy the test project: `rm -rf /tmp/planning-filter && cp -a /tmp/planning-moves /tmp/planning-filter && cd /tmp/planning-filter`. Its SPRINT-0003 "Cart fixes" (active) lists PLN-0002 "Pay with a saved card", PLN-0007 "Cart icon badge", PLN-0005 "Coupon field", PLN-0006 "Empty cart message", PLN-0003 "Fix the total rounding"; SPRINT-0004 "Release prep" (planned) is empty; the Backlog lists PLN-0008 "Wishlist page", PLN-0010 "Order history", PLN-0009 "Gift wrap option", PLN-0011 "Shipping estimate"; SPRINT-0001 and SPRINT-0002 are closed.
2. Start `/tmp/diskette serve --port 7759` there and open http://127.0.0.1:7759/planning.
3. Expect the header bar across the main area with "Planning", the field and Plan a sprint; the title's left edge equals the Cart fixes card's left edge, Plan a sprint's right edge equals its right edge; the field and the button are both 32px tall.
4. Scroll the page down: the bar stays at the top of the main area.
5. Press `/`: the field has focus. Type `CART`.
6. Expect Cart fixes to list PLN-0007 and PLN-0006 under "5 tickets, 13 points · 2 of 5 match"; the Backlog shows "No tickets match" under "4 tickets, 11 points · 0 of 4 match"; Release prep has no tickets, so it shows no match count and keeps "No tickets. Drag tickets here.". After half a second the live region reads "2 tickets match".
7. Press Tab: focus goes to the field's clear button; Tab again: Plan a sprint. Tab on past the Cart fixes heading's controls: PLN-0007's row takes focus. Press Down: PLN-0006.
8. Press Alt+Up on PLN-0006: it shows above PLN-0007 and the live region reads "PLN-0006 moved to position 1 of 2 shown in SPRINT-0003". Run `/tmp/diskette list sprint=SPRINT-0003`: PLN-0002, PLN-0006, PLN-0007, PLN-0005, PLN-0003.
9. Drag PLN-0006 below PLN-0007. The list order becomes PLN-0002, PLN-0007, PLN-0006, PLN-0005, PLN-0003.
10. Run `/tmp/diskette edit PLN-0008 --title "Wishlist cart page"`: within a few seconds PLN-0008 shows in the Backlog. Run `/tmp/diskette edit PLN-0008 --title "Wishlist page"`: it leaves.
11. Drag PLN-0007 into the Backlog, which shows no row: it shows there alone; clear the filter and it is listed by its column with the other Backlog rows. Move it back with its row menu's Move to sprint, SPRINT-0003 (the submenu lists sprints by code).
12. Press Escape in the field: it empties and every row returns. Press Escape again: focus leaves the field.
13. Type `cart`, go to the board with `G` then `B` after leaving the field, and come back with `G` then `P`: the field still reads `cart`, and the board's own filter is empty. Reload: the field is empty.
14. At 390px: the title and Plan a sprint share the first line, the field is on the second at 36px, no sideways scroll; "2 of 5 match" sits on its own line under the tally.
15. While the page loads (delay the `/api/v1/sprints` response by a few seconds), the field is disabled. With `/api/v1/sprints` aborted, the page shows "Cannot load the sprints." and no field; with it answering `[]`, "No sprints yet." and no field.
16. As a reader (intercept `/api/v1/meta` to answer `can_write: false`): the field works and Plan a sprint is absent.
17. Open http://127.0.0.1:7759/ : the board's header looks as before the change at 1440, 940 and 390px.
18. Cleanup: stop the server with Ctrl+C (or by its PID from `ss -ltnp | grep 7759`) and `rm -rf /tmp/planning-filter`.

## User Testing Guide

*Rehearsed 2026-11-03: driven end to end, 2 steps corrected.*

*Needs you: nothing.*

### Setup

1. Rebuilt already: `/tmp/diskette` holds this branch (`cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette` to redo it).
2. Make a throwaway copy of the test project: `rm -rf /tmp/planning-filter-try && cp -a /tmp/planning-moves /tmp/planning-filter-try && cd /tmp/planning-filter-try`.
3. Run `/tmp/diskette serve --port 7760` there in the foreground and open http://127.0.0.1:7760/planning.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Look at the header: a bar across the page with "Planning" lined up with the cards, the filter field and Plan a sprint at the same height. Scroll down: the bar stays at the top.
2. Press `/` and type `cart`. Cart fixes shows PLN-0007 "Cart icon badge" and PLN-0006 "Empty cart message" with "2 of 5 match" after its tally; the Backlog says "No tickets match", and Release prep, which has no tickets, shows no count and keeps "No tickets. Drag tickets here.".
3. Press Tab from the field until PLN-0007 has focus (the clear button, Plan a sprint, the three controls on the Cart fixes heading, then the row), press Down to reach PLN-0006, then press Alt+Up: it moves above PLN-0007. Clear the field with its X: Cart fixes reads PLN-0002, PLN-0006, PLN-0007, PLN-0005, PLN-0003, so PLN-0002 kept its place at the top.
4. Type `cart` again and drag PLN-0006 back below PLN-0007.
5. In a second terminal in `/tmp/planning-filter-try`, run `/tmp/diskette edit PLN-0008 --title "Wishlist cart page"`: PLN-0008 appears in the Backlog. Run `/tmp/diskette edit PLN-0008 --title "Wishlist page"`: it goes.
6. Press Escape: the field empties and every row returns. Press Escape again: focus leaves the field.
7. Narrow the window to a phone width: the field moves to its own line under the title, and "N of M match" moves under the tally.
8. Open the board: its header looks as it did.

### Cleanup

1. Stop the server with Ctrl+C and `rm -rf /tmp/planning-filter-try`.
