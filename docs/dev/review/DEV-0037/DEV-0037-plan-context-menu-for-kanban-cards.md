# Context menu for kanban cards

**Goal:** A kanban card opens one shared menu of its ticket's actions on a right click, the Menu key, Shift+F10 or a 500 ms touch, with the lists, toasts, confirms and copies the drawer already has.

**Architecture:** Phase 1 groundwork in `DropMenu`: one `DropMenuRow` molecule for both panels (submenu rows lead with their glyph) and a typed-letter jump in `useDropMenu.js`. Phase 2 adds `useTicketContextMenu` (module-level registered menu and current code, as `usePlanningRowMenu.js` does) and `TicketContextMenu.vue`, mounted once in `KanbanBoard.vue`, and gives each `KanbanCard.vue` the gestures of `useContextMenu.js`. Phase 3 adds `useLongPress` and cancels a SortableJS touch drag that is under way when the press fires.

**Tech stack:** Vue 3.5.44, vitest 5.1.0 with happy-dom, SortableJS 1.15.7, ESLint with the repo's `local/` rules. Review mode is lean and tdd is on.

## Global constraints

- Every change is web only. Each action uses a route that exists, and the server refuses a viewer's write with 403 as today.
- Conventional Commits subjects that describe the code. No ticket codes, phase or task labels, criterion labels or the word spec in a source file, a test name, a comment or a commit.
- No em dash or en dash, no negative parallelism, no dead spatial metaphor in a comment, a string or a document. Plain error wording, whole-word class names that start with the component's name, a JSDoc comment on every `defineProps` key, a call-signature `@type` on every `defineEmits`, and `@param` and `@returns` on every composable and helper.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`, because `makeLayoutProps` defaults `gap` to `default`.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Search a class's kebab-case name in `web/src` before using it.
- A claim that a library behaves some way is proven by running it at the version the repo pins (SortableJS 1.15.7).
- A UI task lists its states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out.
- A server runs in the foreground and is stopped before an agent finishes.
- The menu's whole copy, quoted for any reviewer: Open, Move to, Move to the top of its lane, Move to the bottom of its lane, Priority, Assign to, Copy link, Copy file path, Archive, Delete permanently, Unassigned, the submenu names "Move CODE to", "Priority of CODE" and "Assign CODE to", the hints "Follows its tickets", "Already first", "Already last" and "Sorted by SORT. Sort by planning order to reorder.", and the shortcuts row "Open the focused card's menu". Toasts come from existing code: "Moved CODE to LANE", "Moved CODE within LANE", "CODE priority set to PRIORITY", "CODE assigned to HANDLE", "CODE unassigned", "Link copied", "Copied FILE".
- Every code review brief includes `docs/wiki/work/review-checklist.md` verbatim.

## Code grounding

Every line below is also a web-only change (server, API, CLI and MCP unchanged: `move`, `edit` with priority or assignee, `delete` and `delete --hard` already exist). A check that cannot apply is left out. Facts were read from the code at the cited function.

- Create: `web/src/components/containers/DropMenuRow.vue`: one row of a menu panel, used by the main panel and the submenu panel.
  - Props: no factory prop applies. Its props are `row` (the item), `title` (its label), `role` (resolved role), `lead` (whether to draw the leading slot), `actions` (a menu of actions), `phone`, `expanded` (the `aria-expanded` of a submenu item). Each gets a JSDoc comment.
  - Reuse: it is the extraction of the two copies of the row markup in `DropMenu.vue`, the `Button` in the `v-for="(row, i) in itemRows"` loop and the one in the `v-for="(subRow, j) in subItemRows"` loop. The submenu copy draws only label, badge and tick, which is why a submenu row has no glyph today.
  - Tier and composition: molecule in `containers/`, made of `Button` (unstyled), `Flex`, `Block`, `Badge`, `Avatar`, `StatusDot`, `IconCheck`, `IconChevronRight`. It forwards the `type`, `priority` and `lead` slots. The row's inner `Flex` keeps `gap` from the existing markup, so no `gap` default changes.
  - Classes: `local/no-shared-class` gives a class to the component whose kebab name is its longest prefix, so every class the row uses moves under `drop-menu-row`. Renames: `drop-menu-item` to `drop-menu-row`, `drop-menu-item-avatar`, `-danger`, `-disabled`, `-back`, `-indent-1`, `-indent-2` to the same suffixes after `drop-menu-row-`, the inner `drop-menu-row` to `drop-menu-row-content`, `drop-menu-lead` to `drop-menu-row-lead`, `drop-menu-label` to `drop-menu-row-label`, `drop-menu-label-text` to `drop-menu-row-label-text`, `drop-menu-tick` to `drop-menu-row-tick`, `drop-menu-chevron` to `drop-menu-row-chevron`. New modifiers `drop-menu-row-actions` and `drop-menu-row-phone` replace the ancestor selectors `.drop-menu:not(.drop-menu-actions)`, `.drop-menu-actions` and `.drop-menu-phone`, which `DropMenu.vue` draws. A grep of `web/src` and `web/tests` finds `drop-menu-item` and the other row classes only in `DropMenu.vue`, `tests/DropMenu.test.js` (lines 105 to 128) and the stand-in buttons of `tests/useDropMenu.test.js` (line 220); `src/styles/app.css` names only `.drop-menu`.
  - Events and docs: no emits; `click` and `mouseenter` fall through to the root `Button`.
  - Shared defaults: `drop-menu-empty`, `drop-menu-heading*`, `drop-menu-separator`, `drop-menu-submenu`, `drop-menu-scrim`, `drop-menu-actions` and `drop-menu-phone` stay in `DropMenu.vue`. `tests/FilterPopover.test.js` reads `.drop-menu-empty`, which stays.
  - Tests: `web/tests/DropMenu.test.js` (extended). Peripheral.
- Modify: `web/src/components/containers/DropMenu.vue`: both panels render `DropMenuRow`; the empty row renders one too and keeps its `drop-menu-empty` class; the row styles move out; the submenu panel passes `lead` from the new `subHasGlyph`.
- Modify: `web/src/composables/useDropMenu.js`: `keydown` gains the typed-letter jump; a helper decides whether a list has a glyph and is used by `hasGlyph` and by a new returned `subHasGlyph` computed over the open submenu's items.
  - Composable state: no new module state. Docs: `@returns` gains `subHasGlyph`.
  - Tests: `web/tests/useDropMenu.test.js` (extended). Core.
- Create: `web/src/components/icons/IconSignal.vue`: Lucide `signal` in the format of `IconColumns3.vue` (Lucide comment line, `svg` with `width="1em"`, `height="1em"`, `viewBox`, `currentColor` stroke, `aria-hidden`). `local/icon-shape` checks it. Tests: none, peripheral.
- Modify: `web/src/components/display/KeyCombo.vue`: `words` gains `or`. Tests: `web/tests/KeyCombo.test.js`.
- Modify: `web/src/composables/useShortcutTable.js`: one row after "Move the focused card". Tests: `web/tests/useShortcutTable.test.js`.
- Create: `web/src/composables/useFieldSaid.js`: returns `{ said }`. `web/eslint/rules/composable-shape.js` allows one export per composable file, so the `SAID` object of `useFieldSave.js` cannot be exported from there.
  - Shared defaults: `SAID` has one reader today, `useFieldSave.js` (`pick` and `flush`); a grep of `web/src` finds no other. Tests: new `web/tests/useFieldSaid.test.js`. Core, because the strings are user-facing contract.
- Modify: `web/src/composables/useFieldSave.js`: reads `said` from `useFieldSaid()` and drops `SAID`, `VOWELS` and `article`. Tests: `web/tests/useFieldSave.test.js` runs unchanged.
- Create: `web/src/composables/useTicketContextMenu.js`: the items, the pick, the registration and the focus rules.
  - Reuse: mirrors `usePlanningRowMenu.js` (`registered`, `current`, `register`, `showFor`, `menuFor`, `pick` in `nextTick`). Submenus come from `useFieldMenus.js` (`laneItems(columns, current, follows)`, `priorityItems(current)`, `assigneeItems(team, current)`); the team is `meta.value?.team` from `useMeta`, as `useTicketFields.js` passes it to `assigneeItems`. Writes are `useTicketWrites.js` `move` and `setFields`; confirms `useTicketRemoval.js` `confirmArchive` and `confirmDelete`; copies `useClipboard.js` `copyTicketLink` and `copyPath`; open is `useTicketRoute().open`; the epic's lane is `useEpicProgress().columnOf`; the sort label is `useBoardSort().sortLabel`; the card order is `useBoard().ordered`; the position helper is `useDropPosition().dropPosition`. The Planning menu is not reused because its groups, closed sprints and rows differ.
  - Composable state: module-level `registered` and `current` as in `usePlanningRowMenu.js`; no watcher and no timer, so no effect scope. `register` releases with `onScopeDispose`.
  - Icons: `IconExternalLink`, `IconColumns3`, `IconArrowUpDown` (twice), `IconSignal`, `IconUser`, `IconLink`, `IconCopy`, `IconArchive`, `IconTrash2`. All exist in `web/src/components/icons/` except `IconSignal`.
  - Docs: JSDoc with `@param` and `@returns` on the composable. Tests: new `web/tests/useTicketContextMenu.test.js`. Core.
- Create: `web/src/components/ticket/TicketContextMenu.vue`: the one `DropMenu`, as `components/planning/PlanningRowMenu.vue` is.
  - Tier and composition: molecule in `ticket/` made of `DropMenu` and `PriorityMark`; no native elements. Classes: none. Events: none. Tests: new `web/tests/TicketContextMenu.test.js`. Peripheral.
- Modify: `web/src/components/board/KanbanBoard.vue`: mounts `TicketContextMenu` once, after the columns.
- Modify: `web/src/components/board/KanbanColumn.vue`: the fold `Button` gets `data-column-toggle`, which the focus rule after a removal finds, as `useCardMoveKeys.js` finds a card by `data-card`.
- Modify: `web/src/components/board/KanbanCard.vue`: the root `Sheet` gets a template ref, `@contextmenu` and `@keydown` from `useContextMenu` (given `menuFor` of the card and the root element through `useComponentElement`, as `PlanningRow.vue` does), and in Phase 3 the pointer handlers of `useLongPress`. The scoped style turns off `-webkit-touch-callout` and `user-select` on `.kanban-card`. Tests: `web/tests/KanbanCard.test.js` (extended). Peripheral.
- Create: `web/src/composables/useLongPress.js`: per-call timer and start point, released with `onScopeDispose`; no module state. Tests: new `web/tests/useLongPress.test.js`. Core.
- Modify, only if the proof in Task 8 shows it is needed: `web/src/composables/useLaneSortable.js` and `web/tests/useLaneSortable.test.js`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-8, AC-10, AC-36, AC-37 | VP-1, VP-3, VP-7 | Tasks 5, 6, 7, the final review fix; `useTicketContextMenu.test.js`, `KanbanCard.test.js` |
| US-2 | AC-2, AC-27, AC-28, AC-29, AC-30, AC-31 | VP-1, VP-6 | Tasks 2, 7; `useDropMenu.test.js`, `DropMenu.test.js`, `KanbanCard.test.js` |
| US-3 | AC-3, AC-4, AC-5, AC-6, AC-7 | VP-2, VP-7 | Tasks 8, 9, 10; `useLongPress.test.js`, `KanbanCard.test.js` |
| US-4 | AC-8, AC-11 to AC-17, AC-22, AC-23, AC-32 | VP-3, VP-4, VP-7 | Tasks 1, 5; `useTicketContextMenu.test.js`, `DropMenu.test.js` |
| US-5 | AC-18 to AC-23, AC-32 | VP-3, VP-4, VP-7 | Tasks 1, 4, 5; `useTicketContextMenu.test.js`, `useFieldSaid.test.js` |
| US-6 | AC-8, AC-24 | VP-5 | Task 5; `useTicketContextMenu.test.js` |
| US-7 | AC-8, AC-25, AC-26, AC-27 | VP-5 | Task 5; `useTicketContextMenu.test.js` |
| US-8 | AC-9 | VP-3 | Task 5; `useTicketContextMenu.test.js` |
| US-9 | AC-34, AC-35 | VP-8 | Task 6; `TicketContextMenu.test.js` |
| US-10 | AC-33 | VP-6 | Task 3; `useShortcutTable.test.js`, `KeyCombo.test.js` |

## Phase 1: DropMenu groundwork

Every `DropMenu` gains submenu rows with their glyph and a typed-letter jump. Nothing on the board changes except those two, so the phase ships and tests alone.

### Task 1: DropMenuRow and submenu glyphs

**Kind:** peripheral (markup and styles move; the glyph rule is one predicate)
**Breaking cases:** a submenu of avatar rows (a handle row and the `nobody` row) at 1440 px must keep the 24 px avatar slot and the 18 px glyph width of the main panel (a shape the old submenu copy never drew); a submenu with no glyph on any row must draw no leading slot, so its labels start at the edge (a menu whose hasGlyph is false); the phone sheet, which draws submenu rows in the main panel, must look as before (the `phone` modifier).

**Files:**

- Create: `web/src/components/containers/DropMenuRow.vue`
- Modify: `web/src/components/containers/DropMenu.vue`, `web/src/composables/useDropMenu.js`
- Test: `web/tests/DropMenu.test.js`, `web/tests/useDropMenu.test.js`

**Interfaces:**

- Consumes: `useDropMenu(props, onPick, panel, onStep, subPanel)` returning `hasGlyph`, `itemRows`, `subItemRows`, `sub`; a row's `raw` item `{ key, label, checked, handle, nobody, type, prio, dot, icon, danger, disabled, back, indent, role, hint, badge, submenu }`.
- Produces: `DropMenuRow` props `row: object`, `title: string`, `role: string`, `lead: boolean`, `actions: boolean`, `phone: boolean`, `expanded: boolean | undefined`; slots `type`, `priority`, `lead` with `item`. `useDropMenu` also returns `subHasGlyph: ComputedRef<boolean>`.

- [x] **Step 1: Write the tests.** In `DropMenu.test.js`, with the existing `open(items, options)` helper and a submenu opened by `Right`:
  - `a submenu row leads with its status dot`: a Move to-style submenu of `{ dot }` rows has a `.status-dot` in each row of the submenu panel.
  - `a submenu row leads with its priority mark through the priority slot`: rows with `prio` call the `priority` slot once each.
  - `a submenu row leads with an avatar for a handle and for nobody`.
  - `a submenu with no glyph draws no leading slot`: no `.drop-menu-row-lead` in the panel.
  - `a phone sheet draws submenu rows in the main panel with their glyph` (existing behavior, pinned).
  - Rename the selectors of the existing cases at lines 105 to 128 to `drop-menu-row` and `drop-menu-row-indent-1`, `-2`, and the stand-in buttons of `useDropMenu.test.js` to `drop-menu-row`.
- [x] **Step 2: Run them, watch them fail.** The new cases fail at their assertions against the old submenu markup (no lead element in the submenu panel); the renamed selectors fail with no match.

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/DropMenu.test.js tests/useDropMenu.test.js
  ```

- [x] **Step 3: Implement.** Create `DropMenuRow.vue` from the main-panel row markup of `DropMenu.vue` (root `Button`, inner `Flex` content, lead with the avatar, nobody, type, priority, dot, icon and lead branches, label with badge, chevron or tick) with the renamed classes and its scoped styles, and the `actions` and `phone` modifiers in place of the ancestor selectors. In `DropMenu.vue`, both loops render `DropMenuRow`; the main panel passes `:lead="role === 'menuitem' || hasGlyph"` and the submenu panel passes `:lead="subHasGlyph"`, `:role="subRow.raw.role || 'menuitem'"`, and forwards the slots. The empty row passes `{ label: noDataText }` with `aria-disabled="true"`. In `useDropMenu.js`, extract the predicate over `handle`, `nobody`, `glyph`, `type`, `prio`, `dot` and `icon` into a helper used by `hasGlyph` and by `subHasGlyph`.
- [x] **Step 4: Run them, watch them pass.** Same command, then `npx vitest run` for the whole suite (the renamed classes must break nothing else).
- [x] **Step 5: Commit.** `refactor(web): draw menu rows with one DropMenuRow and lead submenu rows with their glyph`

### Task 2: Typed-letter jump

**Kind:** core (keyboard rule with an ordering and wrap decision)
**Breaking cases:** two rows starting with the same letter, focus on the first, must go to the second, then wrap to the first (a naive "first match" never leaves the first row); an uppercase `M` typed with Shift must match "Move to" (case); a key with Ctrl, Alt or Meta held, and Space, must not jump (Space activates the row, and Ctrl+C is a copy).

**Files:**

- Modify: `web/src/composables/useDropMenu.js`
- Test: `web/tests/useDropMenu.test.js`, `web/tests/DropMenu.test.js`

**Interfaces:**

- Consumes: `keydown(e)` of `useDropMenu`, which reads `inSub`, `list` (the focused panel's rows), `i` (the focused index), and `itemOf(i)`.
- Produces: `keydown` also handles a single printable character.

- [x] **Step 1: Write the tests.** In `useDropMenu.test.js`, with its `mountMenu` stand-in panels and items Open, Move to sprint, Copy link:
  - `typing a letter focuses the next row that starts with it, ignoring case`.
  - `typing the same letter again moves to the next match and then back to the first`: add a second `C` row.
  - `typing a letter in the submenu jumps within the submenu rows`.
  - `a key with Ctrl, Alt or Meta, and Space, do not jump`.
  - `a typed letter stops the event so no document listener sees it`: a `document` keydown spy is not called for `c`, and is not called for `/`.
  - `a letter with no matching row leaves focus where it is and still stops the event`.

  In `DropMenu.test.js`: `a typed letter in an open menu runs no document shortcut`, with a `document` keydown listener spy, since `useShortcuts.js` and `useDrawerShortcuts.js` already skip while `[data-popover]` exists and only the search shortcut of `useSearchShortcut.js` does not.
- [x] **Step 2: Run them, watch them fail.** The jump cases fail at `document.activeElement` still being the old row; the spy case fails with one call.
- [x] **Step 3: Implement.** In `keydown`, after the submenu and back-row branches and before the final `return`, a `e.key.length === 1`, not `' '`, no `ctrlKey`, `altKey` or `metaKey` branch finds the next row of `list` after `i` (from 0 when `i < 0`) whose item label starts with the key (lowercased on both sides), wrapping, focuses it with `focusRow`, and always calls `e.preventDefault()` and `e.stopPropagation()`. The label of row `n` is read from the panel's item list: `props.items[sub.value].submenu` filtered of separators and headings for the submenu, and the same filter of `view.value` for the main panel (the filter `itemOf` already uses).
- [x] **Step 4: Run them, watch them pass.** Same command as Task 1.
- [x] **Step 5: Commit.** `feat(web): jump to a menu row by typing its first letter`

### Testing

- [x] **Unit** · `web/tests/DropMenu.test.js`: submenu rows lead with dot, priority mark, avatar and nobody; no glyph means no lead; the phone sheet. `web/tests/useDropMenu.test.js`: the letter jump cases above.
- [x] **Feature** · N/A: a `DropMenu` is exercised through the same two test files; the browser pass is the Manual below.
- [x] **Verification** · Verified 2026-11-20 at 1d0d3fd in Chromium at 1440 and 390 px, both themes (progress/phase-2-verification.md): AC-29: pass (VP-6); AC-30: pass (VP-6); AC-32: pass (VP-7). VP-6 for the jump and for no shortcut while a menu is open; VP-7 for the submenu glyphs at 1440 px (tick only after Verified when holds; use the `verification` skill).

  ```
  cd /storage/development/lioneil/diskette/web
  npm run lint
  npm run lint:rules
  npm test
  npm run build
  ```

##### Manual *(covers VP-6, VP-7)*

1. Build and serve the scratch project the User Testing Guide sets up (Setup steps 1 to 3), and open http://127.0.0.1:7799/board at 1440 px.
2. Open a card, then the drawer's Priority chip menu. Expect the rows to lead with priority marks as before.
3. Open the drawer's More actions menu and press `a`. Expect focus on Archive and no New ticket modal.
4. Open the Assign chip's menu and press `u`. Expect focus on Unassigned.
5. Stop the server with Ctrl+C.

## Phase 2: the menu on a card

A card opens the shared menu by mouse and keyboard, and every action works with its toast, confirm and focus rule. The phase ships without the touch gesture, which Phase 3 adds.

### Task 3: IconSignal, the shortcuts row and `or`

**Kind:** peripheral (an icon, a data row and one word)
**Breaking cases:** N/A: a mechanical addition covered by its tests.

**Files:**

- Create: `web/src/components/icons/IconSignal.vue`
- Modify: `web/src/components/display/KeyCombo.vue`, `web/src/composables/useShortcutTable.js`
- Test: `web/tests/KeyCombo.test.js`, `web/tests/useShortcutTable.test.js`

**Interfaces:**

- Consumes: the board group rows of `GROUPS` in `useShortcutTable.js`; `words = ['then', 'to']` in `KeyCombo.vue`.
- Produces: the row `{ keys: ['Menu', 'or', 'Shift', 'F10'], label: "Open the focused card's menu" }` with no `write`, no `key` and no `action`, because the card's own handlers run it; `words` becomes `['then', 'to', 'or']`.

- [x] **Step 1: Write the tests.** `useShortcutTable.test.js`: update the list at line 41 to put the new label after "Move the focused card", and the viewer case at line 65 to `toHaveLength(11)` (the new row is not a write row, so a viewer sees it); add `the menu row has no key, so no handler of the table runs it`. `KeyCombo.test.js`: `draws or as a word between keycaps`, with `['Menu', 'or', 'Shift', 'F10']` giving three keycaps and one `.key-combo-word` reading `or`.
- [x] **Step 2: Run them, watch them fail.** The label list fails at the missing row; the combo fails with `or` drawn as a keycap.

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useShortcutTable.test.js tests/KeyCombo.test.js
  ```

- [x] **Step 3: Implement.** Add the row and the word. Create `IconSignal.vue` in the format of `IconColumns3.vue`, with the comment `<!-- Lucide "signal", https://lucide.dev/icons/signal -->` and these children:

  ```
  <path d="M2 20h.01" />
  <path d="M7 20v-4" />
  <path d="M12 20v-8" />
  <path d="M17 20V8" />
  <path d="M22 4v16" />
  ```

- [x] **Step 4: Run them, watch them pass.** Same command, then `npm run lint:rules` and `npm run lint:js` for the icon-shape check.
- [x] **Step 5: Commit.** `feat(web): list the card menu keys in the shortcuts modal`

### Task 4: useFieldSaid

**Kind:** core (the toast strings are user-visible contract)
**Breaking cases:** `type` with a vowel key (`epic`) must read "an epic" and a consonant key "a bug" (the article rule); `assignee` with the empty key must read "ABC-0001 unassigned" (the empty choice).

**Files:**

- Create: `web/src/composables/useFieldSaid.js`, `web/tests/useFieldSaid.test.js`
- Modify: `web/src/composables/useFieldSave.js`

**Interfaces:**

- Consumes: the five texts now in `SAID` of `useFieldSave.js`: type, priority, assignee, sprint, parent.
- Produces: `useFieldSaid() -> { said: (field: 'type' | 'priority' | 'assignee' | 'sprint' | 'parent', code: string, key: string) => string }`.

- [x] **Step 1: Write the test.** `said` for each field with a set and an empty key: `ABC-0001 is now an epic`, `ABC-0001 is now a bug`, `ABC-0001 priority set to High`, `ABC-0001 assigned to ana`, `ABC-0001 unassigned`, `ABC-0001 added to SPRINT-0001`, `ABC-0001 taken out of its sprint`, `ABC-0001 parent set to ABC-0009`, `ABC-0001 has no parent`.
- [x] **Step 2: Run it, watch it fail.** The import fails because the file is missing, so first create the file with a `said` that returns the empty string and run it: every case fails at `expect('').toBe(...)`.

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useFieldSaid.test.js
  ```

- [x] **Step 3: Implement.** Move `SAID`, `VOWELS` and `article` into `useFieldSaid.js` unchanged and return `{ said: (field, code, key) => SAID[field](code, key) }`. In `useFieldSave.js`, call `useFieldSaid()` in `useFieldSave` and replace `SAID[field](...)` with `said(field, ...)` at its two call sites (`pick` and `flush`).
- [x] **Step 4: Run it, watch it pass.** The new test, then `npx vitest run tests/useFieldSave.test.js` unchanged.
- [x] **Step 5: Commit.** `refactor(web): share the saved-field toast texts through useFieldSaid`

### Task 5: useTicketContextMenu

**Kind:** core (the items, the picks and the focus rules are the feature's logic)
**Breaking cases:** a card in a three-card lane while a text filter hides the first two must still enable "Move to the top of its lane" and move it above the hidden cards (first and last are among every card of the lane except an epic the board hides, so a text filter never changes them); a lane with one card must disable top and bottom with "Already first" for both (hint order: sorted first, then first, then last); the same card picked twice (a ticked lane, a ticked priority, the unassigned choice on an unassigned card) must send no request; an archive confirmed while the card is the only one in its lane must focus the lane's fold button, and a cancelled confirm must focus the card.

**Files:**

- Create: `web/src/composables/useTicketContextMenu.js`
- Test: `web/tests/useTicketContextMenu.test.js`

**Interfaces:**

- Consumes: `useBoard() -> { tickets, ordered, columns }`; `useBoardEpics() -> { isOnBoard(ticket) }`; `useMeta() -> { meta, canWrite }`; `useBoardSort() -> { sortLabel }` and `useBoardView() -> { sort }` (`sort.field === 'manual'` is planning order); `useEpicProgress() -> { columnOf(code) }`; `useFieldMenus() -> { laneItems, priorityItems, assigneeItems }`; `useFieldSaid() -> { said }`; `useTicketWrites() -> { move(code, column, position, keepalive, said), setFields(code, fields, said), archive, remove }`; `useTicketRemoval(writes) -> { confirmArchive(code), confirmDelete(code) }`; `useClipboard() -> { copyTicketLink(code), copyPath(path) }`; `useTicketRoute() -> { open(code) }`; `useDropPosition() -> { dropPosition(lane, code, { after, before }) }`.
- Produces: `useTicketContextMenu(menu = null) -> { items(code) -> MenuItem[], pick(key), current, register(menu), showFor(code, el, opener, at), menuFor(code) -> { show(el, opener, at) } }`.

Item keys: `open`, `move-to` (submenu, children `lane:NAME`), `top`, `bottom`, `priority` (submenu, children `priority:NAME`), `assignee` (submenu, children `assignee:HANDLE`, empty handle for Unassigned), `copy-link`, `copy-path`, `archive`, `delete`. A writer's list is Open, Move to, top, bottom, Priority, Assign to, separator, Copy link, Copy file path, separator, Archive, Delete permanently; a viewer's is Open, separator, Copy link, Copy file path; a code with no card gives an empty list. Each submenu child gets `role: 'menuitemradio'`, each submenu parent `submenuLabel` of `Move CODE to`, `Priority of CODE` or `Assign CODE to`, and Delete permanently `danger: true`.

- [x] **Step 1: Write the tests.** Follow `usePlanningRowMenu.test.js`: `vi.resetModules()`, set `useMeta().meta.value` (columns `todo`, `in-progress`, `done` resolved, a hidden `archived`, `team` of `ana` and `ben`), fill `useBoard().tickets`, mock `@/api/tickets.js` (`moveTicket`, `editTicket`, `archiveTicket`, `deleteTicket`, `getTicket`), `@/composables/useConfirmDialog.js` (`ask`), `@/composables/useClipboard.js` and `vue-router`. Cases:
  - `lists the writer's items in order with the icons and the danger row`.
  - `lists only Open and the copies for a viewer`; `gives no items for a code the board lacks`.
  - `the Move to submenu lists the shown lanes in order and ticks the card's lane` (hidden lane left out, each role `menuitemradio`).
  - `an epic that has tickets disables every other lane with Follows its tickets`.
  - `disables top for the first card and bottom for the last, among every card of the lane even while a filter hides some, and ignoring an epic the board hides`.
  - `disables both with the sort label while the board is not in planning order`: "Sorted by Priority. Sort by planning order to reorder."
  - `the Priority and Assign to submenus tick the ticket's values` (Unassigned ticked for an empty assignee).
  - Picks, each asserted a tick after the call: `lane:in-progress` calls `moveTicket('ABC-0002', 'in-progress', null, false)` and toasts "Moved ABC-0002 to in-progress"; `top` calls it with position 0; `bottom` with the count of the lane's other cards; `priority:High` calls `editTicket` with `{ priority: 'High' }` and toasts "ABC-0002 priority set to High"; `assignee:` sends `{ assignee: '' }` and toasts "ABC-0002 unassigned"; `copy-link` and `copy-path` call the clipboard with the code and with the card's path; `open` pushes `/board/ABC-0002`.
  - `a pick of the ticked value sends no request` for a lane, a priority and an assignee.
  - `puts the old value back and toasts a warning when the server refuses`: `moveTicket` rejects with a 500 error; the card's column is back and the toast kind is `warning`.
  - `focuses the card in its new place after a move`: a fixture list with `[data-column]` and `[data-card]` elements, the card focused after the next tick.
  - `focuses the next card after an archive, else the previous, else the lane's fold button`, and `focuses the card when the confirm is cancelled`.
  - `runs a pick a tick later, after the menu has returned focus`.
- [x] **Step 2: Run it, watch it fail.** Create `useTicketContextMenu.js` with an `items` that returns `[]` and a `pick` that does nothing, then run:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useTicketContextMenu.test.js
  ```

  Every case fails at its assertion (an empty list, no request).
- [x] **Step 3: Implement.** Mirror `usePlanningRowMenu.js` for `register`, `showFor`, `menuFor` and the `pick` in `nextTick`. `items(code)`: find the card in `tickets`; none gives `[]`; start with Open; for a writer add Move to (`laneItems(columns.value, card.column, columnOf(code))`), the top and bottom items, Priority (`priorityItems(card.priority)`), Assign to (`assigneeItems(meta.value?.team ?? [], card.assignee ?? '')`) each child given the `menuitemradio` role, and a separator; then the copies; for a writer a separator, Archive and Delete permanently. First and last are read from `ordered.value` filtered to the card's column and to `isOnBoard` (epics are off the board by default, so a hidden epic never makes a card second). Hints: sorted board first (`Sorted by ${sortLabel}. Sort by planning order to reorder.`), else `Already first` or `Already last`. `pick(key)`: a key of a ticked value returns before any write. Moves call `move(code, column, null)` for a lane, `move(code, column, 0)` for top, and `move(code, column, others)` for bottom, `others` being the count of the lane's other cards in `ordered`, as `drop` in `useLaneSortable.js` passes `others.length` for an unsorted drop; after any move call `await nextTick()`, focus the card by `[data-card="CODE"]` with `{ preventScroll: true }` then `scrollIntoView({ block: 'nearest' })`, as the end of `onMoveKey` in `useCardMoveKeys.js` does, and focus it once more when the move resolved `null`. Priority and assignee go to `setFields(code, { priority }, said('priority', code, name))` and the assignee likewise. Archive and Delete read the neighbor first (the next `[data-code]` in the card's `[data-column]` list, else the previous), call `confirmArchive` or `confirmDelete` from `useTicketRemoval(useTicketWrites())`, and on true focus the neighbor, else the `[data-column-toggle]` of the card's `[data-kanban-column]`, on false the card, mirroring `removeRow` in `usePlanningRowMoves.js`.
- [x] **Step 4: Run it, watch it pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): add the ticket context menu composable`

### Task 6: TicketContextMenu and the board mount

**Kind:** peripheral (wiring a registered menu, as `PlanningRowMenu.vue` does)
**Breaking cases:** a live update that changes the open card's priority must move the tick in the open Priority submenu (reused state: the items are read again, never cached); the card leaving the board while the menu is open (deleted, or archived into a hidden lane) must close the menu; the drawer opening while the menu is open (a left click on the same card, whose mousedown `useDropMenu.js` `outside` ignores because it is inside the opener) must close it.

**Files:**

- Create: `web/src/components/ticket/TicketContextMenu.vue`
- Modify: `web/src/components/board/KanbanBoard.vue`, `web/src/components/board/KanbanColumn.vue`
- Test: `web/tests/TicketContextMenu.test.js`

**Interfaces:**

- Consumes: `useTicketContextMenu(menu) -> { items, pick, current }`; `DropMenu` props `items`, `role`, `keepOpen` and slot `priority` with `item`; `PriorityMark` prop `level`; the `hide()` exposed by `DropMenu`; `useTicketRoute().code`; `useBoard() -> { tickets, isHidden }`.
- Produces: `<TicketContextMenu />` with no props or events.

- [x] **Step 1: Write the tests.** Mount the component with the real `DropMenu`, a card fixture and `useTicketContextMenu().menuFor('ABC-0002').show(anchor, anchor)`:
  - `draws the writer's rows with the roles of the menu pattern`: `role="menu"`, rows `menuitem`, Move to with `aria-haspopup="menu"`, and after `Right` its panel's rows `menuitemradio` with `aria-checked`.
  - `draws the priority mark in the Priority submenu rows`.
  - `ticks the new priority when the ticket changes while the menu is open`: set the card's `priority` in `useBoard().tickets`, expect the ticked row to follow.
  - `closes when its ticket leaves the board`: remove the card, then separately move it to the hidden lane; expect no `[data-popover]`.
  - `closes when a ticket opens in the drawer`: change the mocked route's `code`.
- [x] **Step 2: Run it, watch it fail.**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/TicketContextMenu.test.js
  ```

  Expected failures: the import fails until the component exists, so create it with the `DropMenu` alone and no watch; the close cases then fail at a `[data-popover]` still being present.
- [x] **Step 3: Implement.** `TicketContextMenu.vue` mirrors `PlanningRowMenu.vue`: `useTemplateRef('menu')`, `useTicketContextMenu(menu)`, one `DropMenu` with `role="menuitem"`, `:keep-open="false"`, `:items="items(current)"`, `@pick="pick"` and the `#priority` slot drawing `PriorityMark :level="item.prio"`. Two `watch` calls hide the menu: one when the current code is no longer in `tickets` or its column `isHidden`, one when the route's `code` changes. In `KanbanBoard.vue` render `<TicketContextMenu />` once after the `Flex` of columns. In `KanbanColumn.vue` add `data-column-toggle` to the fold `Button`.
- [x] **Step 4: Run it, watch it pass.** Same command, then `npx vitest run` for the suite.
- [x] **Step 5: Commit.** `feat(web): mount one ticket context menu on the board`

### Task 7: Card gestures

**Kind:** peripheral (event wiring of an existing composable)
**Breaking cases:** the Menu key pressed on a card must open the menu and leave the key's default alone for no other element (the keydown is bound to the card only); a right click on a card while the menu is open for another card must reopen it for the new card with `current` replaced (reused state).

**Files:**

- Modify: `web/src/components/board/KanbanCard.vue`
- Test: `web/tests/KanbanCard.test.js`

**Interfaces:**

- Consumes: `useContextMenu(menu, anchor) -> { onContextmenu, onKeydown }`; `useTicketContextMenu() -> { menuFor(code) }`; `useComponentElement(ref) -> ComputedRef<HTMLElement>`.
- Produces: no new interface; the card's root handles `contextmenu` and `keydown`.

- [x] **Step 1: Write the tests.** Mock `@/composables/useTicketContextMenu.js` to return `menuFor: (code) => ({ show })` with a `vi.fn` `show`:
  - `opens the card's menu at the pointer on a right click`: a `contextmenu` event with `clientX: 120`, `clientY: 80` is default-prevented and `show` is called with the card element twice and `{ x: 120, y: 80 }`.
  - `opens the menu under the card on the Menu key and on Shift+F10`.
  - `ignores other keys`.
- [x] **Step 2: Run it, watch it fail.**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/KanbanCard.test.js
  ```

  The cases fail at `show` never having been called.
- [x] **Step 3: Implement.** In `KanbanCard.vue` add `const card = useTemplateRef('card')`, `const element = useComponentElement(card)`, `const { menuFor } = useTicketContextMenu()` and `const { onContextmenu, onKeydown } = useContextMenu(() => menuFor(props.ticket.code), element)`, as `PlanningRow.vue` does with its `more` ref. Bind `ref="card"`, `@contextmenu="onContextmenu"` and `@keydown="onKeydown"` on the root `Sheet`. Add to `.kanban-card` in the scoped style `-webkit-touch-callout: none;`, `-webkit-user-select: none;` and `user-select: none;`.
- [x] **Step 4: Run it, watch it pass.** Same command, then `npx vitest run`.
- [x] **Step 5: Commit.** `feat(web): open the ticket menu from a card by right click and keys`

### Testing

- [x] **Unit** · `web/tests/useFieldSaid.test.js` (the nine texts); `web/tests/useTicketContextMenu.test.js` (items, picks, no-write picks, refused write, focus); `web/tests/TicketContextMenu.test.js` (roles, live ticks, closing); `web/tests/KanbanCard.test.js` (right click, Menu, Shift+F10); `web/tests/useShortcutTable.test.js` and `web/tests/KeyCombo.test.js` (the row and `or`).
- [x] **Feature** · N/A: the board's feature path is the composable plus the component, tested above with the real `DropMenu`; the browser pass is the Manual below.
- [x] **Verification** · Verified 2026-11-20 and 2026-11-21 at 1d0d3fd, then after the review fixes at 233adc5, in Chromium at 1440 and 390 px in both themes (progress/phase-2-verification.md, progress/fix-report.md, progress/rehearsal.md). AC-1, AC-2, AC-10, AC-27, AC-28, AC-31, AC-36: pass (VP-1); AC-8, AC-9, AC-11, AC-13, AC-15, AC-16, AC-18, AC-20: pass (VP-3); AC-12, AC-14, AC-17, AC-19, AC-21, AC-22, AC-23: pass (VP-4); AC-24, AC-25, AC-26: pass (VP-5); AC-33: pass (VP-6); AC-37: pass (VP-7); AC-34, AC-35: pass (VP-8). Bar: VP-1, VP-3, VP-4, VP-5, VP-6 (the shortcuts row), VP-7 at 1440 px, VP-8 (tick only after Verified when holds; use the `verification` skill). VP-7 at 390 px and the touch part of VP-2 wait for Phase 3.

  ```
  cd /storage/development/lioneil/diskette/web
  npm run lint
  npm run lint:rules
  npm test
  npm run build
  cd ..
  gofmt -l .
  go vet ./...
  go test ./...
  go build ./cmd/diskette
  ```

##### Manual *(covers VP-1, VP-3, VP-4, VP-5, VP-8)*

1. Run the User Testing Guide's Setup steps 1 to 3 and open http://127.0.0.1:7799/board at 1440 px.
2. Right-click ABC-0003. Expect the menu at the pointer and no browser menu; focus on Open.
3. Press Escape. Expect focus on ABC-0003's card. Press Shift+F10: the menu opens under the card.
4. Open Priority with Right; pick Critical. Expect the card's priority mark to change at once and the toast "ABC-0003 priority set to Critical". Run `/storage/development/lioneil/diskette/diskette show ABC-0003` in the scratch project and expect `Critical`.
5. Open the menu, Move to, pick Review. Expect ABC-0003 in Review, focus on it, and the toast "Moved ABC-0003 to review".
6. With the menu open on ABC-0004, run `/storage/development/lioneil/diskette/diskette edit ABC-0004 --priority Critical` in a second shell. Expect the tick in an open Priority submenu to move to Critical. Then run `/storage/development/lioneil/diskette/diskette delete ABC-0004 --hard --yes`; expect the menu to close.
7. Cleanup: Ctrl+C on the server and `rm -rf /tmp/card-menu-guide`.

## Phase 3: the long press

A touch that rests on a card for 500 ms opens the same menu, without a drag, a scroll or the drawer. It ships after Phase 2 because it needs the browser proof before any code.

### Task 8: Prove how SortableJS behaves under a still touch

**Kind:** core (every later decision rests on the finding; nothing here is source)
**Breaking cases:** N/A: a proof task that changes no source.

**Files:**

- Create: a throwaway script outside the repo (for example in a `mktemp -d` directory) and a note under `docs/sdd/` (gitignored) recording the finding
- Modify: none

**Interfaces:**

- Consumes: the Phase 2 board served by `diskette serve`; `useLaneSortable.js` creating SortableJS 1.15.7 with `delay: 150` and `delayOnTouchOnly: true`; Chromium builds cached in `~/.cache/ms-playwright`.
- Produces: written answers to the four questions below, which Task 9 and 10 follow.

- [x] **Step 1: Build and serve.** Run the User Testing Guide's Setup steps 1 to 3 (the build embeds the web, so the board under test has the pinned SortableJS and the Phase 2 menu).
- [x] **Step 2: Drive a still touch.** Install Playwright in an empty directory outside the repo with a version whose browser is in `~/.cache/ms-playwright`, open a context with `hasTouch: true`, `isMobile: true` and a 1440 px wide viewport, and a second one at 390 px. On http://127.0.0.1:7799/board press a card with `page.touchscreen` events through a CDP session (`Input.dispatchTouchEvent` with `touchStart`, a 700 ms wait, `touchEnd`), recording from the page: the order and times of `pointerdown`, `touchstart`, `contextmenu`, `pointerup`, `touchend`, `click` on the card; whether the lane's list gets the `kanban-card-ghost` or `kanban-card-chosen` class and the card's `kanban-card-drag` clone appears; and the card's lane and rank after `touchEnd`.
- [x] **Step 3: Answer four questions in the note.**
  - Does a still touch past 150 ms start a drag (ghost and clone present at 500 ms)?
  - Does the browser fire `contextmenu` on its own at about 500 ms on the card, and when, relative to a 500 ms timer?
  - After the menu opens at 500 ms and the finger lifts, does the card stay in place, and does a `click` follow?
  - Which cancel leaves the card in place and no clone or class behind, tried in this order, each in a fresh page: (a) dispatching `pointercancel` then `touchcancel` on the card at 500 ms; (b) calling `sortable.option('disabled', true)` then `false` through `Sortable.get(list)`; (c) dispatching `pointerup` and `touchend` on `document` at 500 ms and letting `useLaneSortable.js` `drop` put the card back (its `e.oldIndex === e.newIndex` check returns before any `move`).
- [x] **Step 4: Run the control.** Repeat Step 2 with a 20 px move after 100 ms. Expect a drag, unchanged from today, so the cancel must never fire for it.
- [x] **Step 5: Record and stop.** Write the four answers and the chosen cancel into the note, stop the server with Ctrl+C, and delete the throwaway directory. A cancel that none of (a), (b) or (c) delivers is reported to the controller before Task 9, since the design's "the menu opening cancels any drag" then needs a different mechanism.

### Task 9: useLongPress

**Kind:** core (timing, distance and the swallowing of the click are the gesture's logic)
**Breaking cases:** a move of (6, 8) px, which is exactly 10 px away, must still fire and a move of (7, 8), 10.6 px, must not (non-axis distance, Euclidean not per-axis); a press released at 300 ms and a second press started at 400 ms must fire at 900 ms and not at 500 ms (reused state, a timer left from the first press); the click that follows a fired press must be swallowed once and the next, ordinary click must pass (a flag left set).

**Files:**

- Create: `web/src/composables/useLongPress.js`
- Test: `web/tests/useLongPress.test.js`

**Interfaces:**

- Consumes: nothing from the app; the handlers take `PointerEvent`-shaped objects (`pointerType`, `pointerId`, `clientX`, `clientY`, `preventDefault`, `stopPropagation`).
- Produces: `useLongPress(onPress: (point: { x: number, y: number }) => void) -> { onPointerdown, onPointermove, onPointerup, onPointercancel, onClickCapture, onContextmenuCapture }`, each `(e) => void`. The 500 ms delay and the 10 px slop are module constants.

- [x] **Step 1: Write the tests** with `vi.useFakeTimers()` and an `effectScope` to run the composable:
  - `fires at 500 ms of a still touch with the point it started at` and `does not fire at 499 ms`.
  - `fires after a 6 by 8 px move and not after a 7 by 8 px move`.
  - `never fires for a mouse or a pen`.
  - `a pointerup or a pointercancel before 500 ms clears the press, and a second press fires 500 ms after its own start`.
  - `a second pointer down clears the press`.
  - `swallows the click that follows a fired press once`: `preventDefault` and `stopPropagation` called on the first click only.
  - `swallows the contextmenu that follows a fired press`.
  - `clears its timer when the scope stops`.
- [x] **Step 2: Run it, watch it fail.** Create the file with handlers that do nothing, then:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useLongPress.test.js
  ```

  Each case fails at `onPress` not having been called, or the swallow calls not having happened.
- [x] **Step 3: Implement.** One `setTimeout` per press, started by a touch `pointerdown` with the start point kept; `pointermove` clears it when the distance from the start exceeds 10 px; `pointerup` and `pointercancel` clear it; a second `pointerdown` restarts it only for a new press and clears a running one for a second pointer. When the timer fires, it sets a `swallow` flag, calls `onPress(start)` and runs the cancel the Task 8 note chose against the pressed element's lane. The click and contextmenu capture handlers call `preventDefault` and `stopPropagation` while `swallow` is set, and the click handler clears it; a new `pointerdown` also clears it. `onScopeDispose` clears the timer.
- [x] **Step 4: Run it, watch it pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): add a long press gesture for touch`

### Task 10: Long press on the card

**Kind:** peripheral (wiring and one style)
**Breaking cases:** at 390 px a long press must open the bottom sheet with the card still in its lane, and at 1440 px with touch emulation it must open at the touch point (both widths of `useDropMenu.js` `show`); a long press by a viewer, whose lanes are not sortable, must open the menu with only Open and the copies; a drag that starts at once (a 20 px move after 100 ms) must still drag and open no menu.

**Files:**

- Modify: `web/src/components/board/KanbanCard.vue`; `web/src/composables/useLaneSortable.js` and `web/tests/useLaneSortable.test.js` only when Task 8 shows the cancel needs the Sortable instance
- Test: `web/tests/KanbanCard.test.js`

**Interfaces:**

- Consumes: `useLongPress(onPress)` from Task 9; `menuFor(code).show(el, opener, at)` from Task 5.
- Produces: the card binds `@pointerdown`, `@pointermove`, `@pointerup`, `@pointercancel`, `@click.capture` and `@contextmenu.capture` from `useLongPress`, with `onPress` calling `menuFor(code).show(element, element, point)`.

- [x] **Step 1: Write the tests** in `KanbanCard.test.js` with fake timers:
  - `opens the card's menu at the touch point after 500 ms of a still touch`: a touch `pointerdown` at (40, 90) then 500 ms gives `show(element, element, { x: 40, y: 90 })`.
  - `opens no menu when the touch moves 11 px first`.
  - `the click after a long press does not follow the link`: the card's click default is prevented.
- [x] **Step 2: Run it, watch it fail.**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/KanbanCard.test.js tests/useLaneSortable.test.js
  ```

  The new cases fail at `show` not being called.
- [x] **Step 3: Implement.** Bind the handlers on the root `Sheet` next to the Task 7 ones. If Task 8 chose a cancel through the Sortable instance, `useLaneSortable.js` exposes it the way the note says and its test pins the call; otherwise `useLaneSortable.js` is untouched.
- [x] **Step 4: Run it, watch it pass.** Same command, then the full suite. Then, in a real browser with touch emulation at 390 px and at 1440 px, check hover, focus, the open sheet, the dark theme and that the card stays in place after the touch ends.
- [x] **Step 5: Commit.** `feat(web): open the card menu with a long press`

### Testing

- [x] **Unit** · `web/tests/useLongPress.test.js` (timing, slop, mouse, restarts, swallowing, scope release); `web/tests/KanbanCard.test.js` (the long press wiring); `web/tests/useLaneSortable.test.js` only if Task 8 changed `useLaneSortable.js`.
- [x] **Feature** · N/A: the gesture needs a real browser and touch emulation, which the proof script and the Manual below drive.
- [x] **Verification** · Verified 2026-11-21 at 233adc5 in Chromium touch emulation at 390 and 1440 px (progress/task-10-report.md, progress/fix-report.md, progress/rehearsal.md). AC-3, AC-4, AC-5, AC-7, AC-38: pass (VP-2); AC-6: pass in markup and style, the browser's own long press menu and link preview show only on a real device (VP-2); AC-32 at 390 px: pass (VP-7). Bar: VP-2 and VP-7 at 390 px (tick only after Verified when holds; use the `verification` skill). All of VP-1 to VP-8 now have a phase that proves them.

  ```
  cd /storage/development/lioneil/diskette/web
  npm run lint
  npm run lint:rules
  npm test
  npm run build
  cd ..
  gofmt -l .
  go vet ./...
  go test ./...
  go build ./cmd/diskette
  ```

##### Manual *(covers VP-2, VP-7)*

1. Run the User Testing Guide's Setup steps 1 to 3. Open http://127.0.0.1:7799/board in Chrome with touch emulation (DevTools device toolbar, Responsive, Touch) at 390 px.
2. Press and hold ABC-0002 for one second without moving. Expect the bottom sheet at 500 ms, the card still in Todo, no drawer, and no browser long press menu.
3. Press Open. Expect the drawer.
4. Press a card and drag it 40 px at once. Expect a drag, no menu.
5. Switch the toolbar to 1440 px with touch kept on and long press ABC-0002. Expect the menu at the touch point.
6. Cleanup as in the User Testing Guide.

## User Testing Guide

*Rehearsed 2026-11-21: driven once, 3 steps corrected and re-driven.*
*Needs you: Walkthrough step 14 (a touch screen, or Chrome's touch emulation; the browser's own long press menu and the iOS link preview show only on a real device) and step 15 (a second device on your network, for the read-only viewer).*

### Setup

1. Build the branch with the web:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

2. Make a scratch project (never the source repo):

   ```
   rm -rf /tmp/card-menu-guide
   mkdir /tmp/card-menu-guide
   cd /tmp/card-menu-guide
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ABC --name Menu
   $D team add ana --name "Ana Reyes"
   $D team add ben --name "Ben Cruz"
   $D sprint new "S1"
   $D new "Cart totals" --type feature --column todo
   $D new "Coupon rounding" --type bug --priority High --column todo --assignee ana
   $D new "Bump the Go toolchain" --type task --priority Low --column todo
   $D new "Refund email" --type task --column todo
   $D new "Checkout" --type epic
   $D new "Pay by card" --type feature --column in-progress --parent ABC-0005
   ```

3. Run the server in the foreground (Ctrl+C stops it) and open http://127.0.0.1:7799/board in Chrome at a window 1440 px wide, in the light theme:

   ```
   $D serve --port 7799
   ```

4. Needs you, for step 15: a second device on the same network, such as a phone.

### Walkthrough *(covers VP-1 to VP-8)*

1. US-1: right-click ABC-0003 "Bump the Go toolchain". Expect the menu at the pointer, no browser menu, the items Open, Move to, Move to the top of its lane, Move to the bottom of its lane, Priority, Assign to, a line, Copy link, Copy file path, a line, Archive and Delete permanently in red, each with its icon, and focus on Open. ABC-0003 keeps its focus ring while the menu is open, and a screen reader names the menu "Actions for ABC-0003".
2. US-2: press Escape. Expect focus on ABC-0003. Press Shift+F10: the menu opens under the card. Press Down twice, End, Home, then type `p`: focus goes to Priority. Type `d`: focus goes to Delete permanently.
3. US-2: press Home, then Down to Move to, then Right. Expect a second panel on the right with Backlog, Todo, In progress, Review and Done, each led by its status dot, Todo ticked. Press Left: the panel closes with focus on Move to. Press `c` with the menu open: no New ticket modal opens.
4. US-4: in Move to, pick Review. Expect ABC-0003 in Review, focus on it, and the toast "Moved ABC-0003 to review". Then run `$D show ABC-0003` in a second shell: the column is review.
5. US-4: right-click ABC-0001 (first in Todo). Expect "Move to the top of its lane" dimmed with the hover hint "Already first". Pick "Move to the bottom of its lane". Expect ABC-0001 last in Todo and the toast "Moved ABC-0001 within todo".
6. US-5: right-click ABC-0002, open Priority. Expect Critical, High, Medium, Low and Trivial each led by its mark, High ticked. Pick Trivial: the card's mark changes at once and the toast reads "ABC-0002 priority set to Trivial". Reopen Priority and pick Trivial again: no toast, no change.
7. US-5: open Assign to on ABC-0002. Expect ana and ben led by avatars, then Unassigned, ana ticked. Pick Unassigned: the avatar leaves the card and the toast reads "ABC-0002 unassigned". Then pick ben: "ABC-0002 assigned to ben".
8. US-4: open Settings and turn on "Show epics on the board". Right-click ABC-0005 "Checkout" (the epic). Open Move to. Expect every lane but In progress dimmed with "Follows its tickets", and Todo not ticked, In progress ticked.
9. US-4: choose Priority in the toolbar's sort menu so the board is sorted by priority, right-click any card. Expect top and bottom dimmed with "Sorted by Priority. Sort by planning order to reorder." Switch the sort back to Planning order.
10. US-6: right-click ABC-0004, pick Copy link, and paste into the address bar: it opens `http://127.0.0.1:7799/board/ABC-0004`. The toast reads "Link copied". Pick Copy file path: the toast reads "Copied ABC-0004-ticket-refund-email.md" and the clipboard holds the absolute path under `/tmp/card-menu-guide/docs/dev/`.
11. US-7: Todo now reads ABC-0002, ABC-0004, ABC-0001. Right-click ABC-0004 and pick Archive. Expect the confirm "Archive ABC-0004?"; press Cancel: focus on the card. Pick Archive again and confirm: the card leaves and focus is on ABC-0001, the next card. Right-click ABC-0001 (now last), pick Delete permanently, type `ABC-0001`, confirm: focus goes to ABC-0002, the previous card. Right-click ABC-0003, alone in Review, pick Archive and confirm: focus goes to the Review lane's fold button, named "Collapse Review".
12. US-9: right-click ABC-0002, open Priority, and in a second shell run `$D edit ABC-0002 --priority Critical`. Expect the tick to move to Critical. Then run `$D delete ABC-0002 --hard --yes`: the menu closes.
13. US-10: press `?`. Expect, in "On the board", the row "Menu or Shift F10 Open the focused card's menu" after "Move the focused card". Also with the menu open on a card, left-click that same card: the menu closes and the drawer opens; close the drawer. Then collapse the Done lane with its header button, focus ABC-0006, press Shift+F10 and pick Move to, Done: focus goes to Done's lane button, named "Expand Done". Press it to expand Done again.
14. US-3, needs you: at 390 px with touch (a phone, or Chrome's device toolbar with touch), press and hold ABC-0006 for one second without moving. Expect the bottom sheet at about half a second, still open after you lift the finger, Move to showing its lanes under a "Move to" back row, the card still in its lane, no drawer and no browser long press menu. Touch a card, wait about a quarter of a second, then drag it into another lane: it moves and no menu opens. A swipe that starts at once scrolls the board, as today. At 1440 px with touch emulation, a long press opens the menu at the touch point.
15. US-8, needs you: stop the server and run it open to the network, then open `http://ADDRESS:7799/board` on the second device, with ADDRESS the first one `hostname -I` prints. Right-click or long press a card: expect only Open, a line, Copy link and Copy file path.

    ```
    $D serve --host 0.0.0.0 --port 7799
    ```

16. Sibling stories, not runnable yet: the same menu on Planning rows and epics (DEV-0170) and a double-click to open a card (DEV-0169).
17. Both themes and widths: in the dark theme (Settings, Appearance), and again at 390 px, right-click ABC-0006 (or long press it at 390 px), open Move to, then Priority. Expect visible focus rings, readable dimmed rows and no sideways page scroll; the menu matches `docs/dev/in-progress/DEV-0037/mockup/index.html`.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the scratch project:

   ```
   rm -rf /tmp/card-menu-guide
   ```
