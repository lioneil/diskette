# Drag a selection of rows on the Planning page

**Goal:** A writer with two or more rows selected on the Planning page drags one of the selected rows and the whole selection goes with it: a count badge on the lifted row, the other selected rows faded in place, the would-be tallies on the headings, and on the drop the tickets placed together at the drop line in page order, through the selection bar's batch writes.

**Architecture:** SortableJS keeps dragging the one row under the pointer. `usePlanningDrag` records the codes a drag moves, which the headings' tallies and the rows' fade read. `usePlanningSortable` starts a selection drag when the dragged row is selected and two or more rows are, and on the drop counts the drop index among the unselected rows and calls a new `usePlanningBatchMoves.moveToPlace`, which writes one `saveEdit` per ticket in page order inside the existing batch frame. `PlanningRow` renders the count badge, shown only inside the lifted copy. The server, the API, the CLI and MCP do not change.

**Tech stack:** Vue 3 `<script setup>`, SortableJS 1.15.7 (`forceFallback`), Vitest with happy-dom (`npm --prefix web test`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm --prefix web run lint`), the Gesso tokens in `web/src/styles/imago-tokens.css` and `web/src/styles/retro-tokens.css`.

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0089/DEV-0089-spec-drag-a-selection-of-rows-on-the-planning-page.md`. **Mockup:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0089/mockup/index.html`, built in Phase 1 and approved by the user before Phase 2 starts.

**Branch:** `feature/DEV-0089-drag-a-selection-of-planning-rows`, made from `origin/main` at `36ef5617` on 2026-12-10, with no upstream. Every command runs from `/storage/development/lioneil/diskette` unless a step names another folder.

## Global constraints

- Commits are Conventional Commits subjects only, with no trailer and no attribution of any kind, and name no ticket code, phase, task, criterion or docs path in source, tests or commit messages. A commit whose diff is only files under `docs/dev/` may name the code.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited. Every review brief includes `docs/wiki/work/review-checklist.md` verbatim.
- Every implementation brief includes the "Lessons for agent briefs" list from `CLAUDE.md` and the lessons under Briefs and premises, Tests and Testing guides in `docs/wiki/work/retro-lessons.md`.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup. A class of another component is never written in a component's template or style (`local/no-shared-class`); a parent styles a child's element through a `data-` attribute, as `PlanningRows.vue` does with `.planning-rows-lifted > [data-planning-row]`.
- Before adding a class, search its kebab-case name in `web/src`. Searched on 2026-12-10 with no hit: `planning-row-faded`, `planning-row-count`, `data-planning-row-count`.
- A prop a factory in `web/src/props/` declares comes from that factory, with no exception. This work adds no prop.
- Every composable and helper keeps `@param` and `@returns`, updated for each changed signature. A composable reads a ref or getter input with `toValue()`.
- When a shared signature changes, every caller is updated and checked: `usePlanningGroups.tallyAfter` is called from `web/src/composables/usePlanningDrag.js` (`shownTally`) and `web/src/composables/usePlanningRowMoves.js` (`send`, the `told` line), and tested in `web/tests/usePlanningGroups.test.js`.
- Testing effort: no test by default. This plan adds unit cases only for the drop's placement and refusal (`usePlanningBatchMoves`), the several-code tally, and the drop index; it updates the existing cases whose expectations change.
- No em dash or en dash in code, comments, strings or commit messages. US spelling.
- Visible changes approved (mockup approved 2026-12-10, `docs/dev/in-progress/DEV-0089/mockup/`, faded style (a), badge `primary`): during a drag, every selected row other than the dragged one, and the dragged row's own place in every drag, one row or several, take faded style (a): the row's fill removed (the selected tint too), the title in `--text-dim`, the type glyph, priority mark, status dot and drag handle at `opacity: 0.5`, the avatar's fill at half strength (`color-mix(in srgb, <its fill> 50%, transparent)`) with its initials in `--text-dim`; the code, status text, labels and points stay as they are. The lifted copy of a selected row with others selected shows a solid `primary` `Badge` with the count, 22 px high and at least 22 px wide, radius 11 px, font size `--fs-xs`, at `top: -9px` and `right: -6px` of the lifted row, with a `0 0 0 2px var(--surface)` ring. The lifted row is 48 px narrower than its list (it keeps today's `translate(24px, 12px) rotate(-1.2deg)`), so its right edge is 24 px inside the list's and the badge stays inside the window at 390 px; amended at review on 2026-12-10: it narrows only where the rows use their three-line layout (a list under 560 px) and keeps today's full width wherever a row is one line. The lifted copy shows no checkbox and no selected tint, as the mockup draws it. Any other visible difference is a regression to fix.
- User-visible strings, exactly: "Moved 3 tickets to SPRINT-0002, now 12 points", "Moved 3 tickets to position 3 in SPRINT-0002", "3 tickets moved to position 2 of 5 in SPRINT-0002", "3 tickets moved to position 2 of 3 shown in SPRINT-0002" (with a filter on), "Moved 2 of 3 tickets. DRG-0006 changed elsewhere.", "Sorted by Priority. Drop the tickets on another group to move them.", the shortcut row "Cancel a drag" (keys Esc) in the Keyboard shortcuts modal's "On the Planning page" group, and the existing "Moved 3 tickets to the backlog" and "1 done ticket is not listed there.".
- Before hand-off, check each UI task in a real browser: hover, the drag in progress, the dark theme, a Retro theme and 390 px with touch emulation. happy-dom lays nothing out.
- Any server runs in the foreground and is stopped before the agent finishes.
- The plan's code is untested until its task's test runs. A wrong snippet is fixed by the task's implementer against the real file.

## Code grounding

- Create: `docs/dev/in-progress/DEV-0089/mockup/index.html`, `mockup.js`, `styles/mockup.css`, `styles/imago-tokens.css`, `styles/retro-tokens.css`: the static mockup of a selection drag.
  - Reuse: `docs/dev/done/DEV-0088/mockup/` (its review panel, rows, selection bar and toast), with the tokens copied fresh from `web/src/styles/imago-tokens.css` and `web/src/styles/retro-tokens.css`.
  - Layers: none; a document.
- Modify: `web/src/composables/usePlanningGroups.js`: `tallyAfter(group, code)` becomes `tallyAfter(group, codes, to)`.
  - Reuse: `rowsFor`, `tally` and `isOpen` in the same file.
  - Events and docs: the `@returns` entry for `tallyAfter` is rewritten for the new arguments.
  - Shared defaults: `usePlanningDrag.js` `shownTally` and `usePlanningRowMoves.js` `send` (the `told` line, `tallyAfter(group, code)`), and the cases at `web/tests/usePlanningGroups.test.js` lines 166 to 180.
  - Tests: `web/tests/usePlanningGroups.test.js`, core (the headings' numbers).
  - Layers: web only; the server's sprint totals are unchanged.
- Modify: `web/src/composables/usePlanningDrag.js`: `begin` takes the codes, `drag` holds them, `isFaded(code)` is added, `shownTally` counts every code.
  - Composable state: the module-level `drag` ref, as today.
  - Tests: `web/tests/usePlanningDrag.test.js`.
- Modify: `web/src/composables/usePlanningRowMoves.js`: `send` passes `[code]` and `group.code` to `tallyAfter`; `placeText(code, group)` joins the returned object.
  - Events and docs: the `@returns` list names `placeText`.
  - Tests: the existing `web/tests/usePlanningRowMoves.test.js` cases pass unchanged.
- Modify: `web/src/composables/usePlanningBatchMoves.js`: adds `moveToPlace(group, index, lead)`, the drop's report in `run`, and the lead row in `restoreFocus`.
  - Reuse: `run`, `write`, `summary`, `undo` and `restoreFocus` in the same file; `usePlanningFilter.placeAmong` and `shownRowsFor`; `usePlanningRowMoves.placeText`.
  - Tests: `web/tests/usePlanningBatchMoves.test.js`, core.
- Modify: `web/src/composables/usePlanningSortable.js`: `onStart` starts a selection drag; `drop` sends a selection to `moveToPlace` or `moveTo`.
  - Reuse: `usePlanningSelection` (`selected`, `count`, `isSelected`), `usePlanningBatchMoves` (`moveToPlace`, `moveTo`), `usePlanningGroups.groupOf`.
  - Tests: `web/tests/usePlanningSortable.test.js`; the expectation at line 140 gains `codes: ['DEV-0001']`.
- Modify: `web/src/components/planning/PlanningRow.vue`: the faded class and the count badge.
  - Reuse: `Badge` from `web/src/components/feedback/Badge.vue`, already imported for the points.
  - Tier and composition: a molecule; the badge is the `Badge` atom with the `color` the mockup approves from Badge's set (`default`, `primary`, `info`, `success`, `warning`, `error`).
  - Classes: `planning-row-faded` and `planning-row-count`, both searched with no hit; the badge also carries `data-planning-row-count` for the parent's rule.
  - Events and docs: the component's doc comment names the badge and the fade.
  - Tests: none, under Testing effort; the User Testing Guide covers it.
- Modify: `web/src/components/planning/PlanningRows.vue`: `.planning-rows-origin` takes the approved faded style; `.planning-rows-lifted :deep([data-planning-row-count])` shows the badge.
  - Classes: no new class.
  - Tests: none, under Testing effort.
- Modify (review fixes): `web/src/components/images/Avatar.vue`: a boolean `faded` prop (no factory in `web/src/props/` holds the concept; only Avatar draws it), styled inside Avatar; `web/src/components/feedback/StatusDot.vue`: a `data-status-dot` hook on its root; `web/src/composables/usePlanningRowSelect.js`: returns `count` and `hasOthers` for the badge.
- Modify (Escape cancel): `web/src/composables/usePlanningSortable.js`: a capture-phase Escape listener on the window for the length of a drag, which ends SortableJS's drag through the drop event it listens for (`node_modules/sortablejs/modular/sortable.esm.js` lines 1313 to 1318: `pointerup`, `mouseup`, `touchend` on the document) and makes `drop` put the rows back and write nothing; `web/src/composables/useShortcutTable.js`: the row `{ keys: ['Esc'], label: 'Cancel a drag', write: true }` in the `planning` group, with no action, as the selection's Esc row has none.
  - Reuse: the window capture listener of `usePlanningSelectionKeys.js` (`onEscape`), which this one runs ahead of while a drag is in progress, and the put-back already in `drop`.
  - Tests: none under Testing effort; the User Testing Guide drives it.
- Layers: the server (`internal/`), the API, the CLI and the MCP tools are unchanged; the drop sends `PATCH /api/v1/tickets/{code}` with `sprint` and `position`, which `useTicketWrites.saveEdit` already sends for the selection bar.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-18 | VP-1 | Task 4, Task 5, `web/tests/usePlanningSortable.test.js` |
| US-2 | AC-1, AC-2, AC-3, AC-20 | VP-1 | Task 1, Task 2, Task 5 |
| US-3 | AC-4, AC-5 | VP-1, VP-2 | Task 2, `web/tests/usePlanningGroups.test.js`, `web/tests/usePlanningDrag.test.js` |
| US-4 | AC-6, AC-7, AC-8, AC-10, AC-14, AC-15, AC-16 | VP-3, VP-4 | Task 3, Task 4, `web/tests/usePlanningBatchMoves.test.js` |
| US-5 | AC-11 | VP-1 | Task 4, `web/tests/usePlanningSortable.test.js` |
| US-6 | AC-12, AC-13 | VP-5 | Task 3, `web/tests/usePlanningBatchMoves.test.js` |
| US-7 | AC-9, AC-14, AC-17, AC-19 | VP-1, VP-3, VP-4 | Task 3, Task 4, Task 5 |
| US-8 | AC-18 | VP-1 | Task 4, User Testing Guide step 14 |
| US-11 | AC-22, AC-23, AC-24 | VP-6 | Task 6, User Testing Guide steps 6 and 7 |

## Phase 1: Mockup

A static mockup of the selection drag, which the user approves before any UI is built. It ships no code.

### Task 1: The drag mockup

**Kind:** peripheral (a document)
**Breaking cases:** the faded rows' text against their background in the Retro Dark theme, the darkest fill (targets a fade that passes only in Imago); the badge on the lifted row at 390 px, where the row is narrowest (targets a badge clipped by the window edge).

**Files:**

- Create: `docs/dev/in-progress/DEV-0089/mockup/index.html`, `docs/dev/in-progress/DEV-0089/mockup/mockup.js`, `docs/dev/in-progress/DEV-0089/mockup/styles/mockup.css`, `docs/dev/in-progress/DEV-0089/mockup/styles/imago-tokens.css`, `docs/dev/in-progress/DEV-0089/mockup/styles/retro-tokens.css`

- [x] **Step 1: Copy and reshape.** Copy `docs/dev/done/DEV-0088/mockup/` to `docs/dev/in-progress/DEV-0089/mockup/`, replace both token files with fresh copies of `web/src/styles/imago-tokens.css` and `web/src/styles/retro-tokens.css`, and change the page to this data: the active sprint `SPRINT-0001` "Now" holding `DRG-0001` "Active open" (3 points, todo), `DRG-0002` "Active in progress" (5, in progress) and `DRG-0003` "Active done" (2, done, below the Done line); the planned sprint `SPRINT-0002` "Next" holding `DRG-0004` "Next first" (2) and `DRG-0005` "Next last" (1); the Backlog holding `DRG-0006` "Backlog three" (3), `DRG-0007` "Backlog five" (5), `DRG-0008` "Backlog one" (1), `DRG-0009` "Backlog eight" (8), `DRG-0010` "Backlog two" (2) and `DRG-0011` "Backlog four" (4). `DRG-0002`, `DRG-0006` and `DRG-0008` are selected, and the selection bar reads "3 selected · 9 points".
- [x] **Step 2: Scenarios.** The panel's Scenario buttons show:
  1. "Selected": the page before a drag.
  2. "Dragging 3": the lifted copy of `DRG-0008` beside the pointer with a count badge reading 3 at its top end corner; `DRG-0002`, `DRG-0006` and the place `DRG-0008` left shown in the faded style; the drop line between `DRG-0004` and `DRG-0005`; the headings in their would-be style reading "2 tickets, 5 points" (Now), "5 tickets, 12 points" (Next) and "4 tickets, 19 points" (Backlog).
  3. "Dropped": Next reading `DRG-0004`, `DRG-0002`, `DRG-0006`, `DRG-0008`, `DRG-0005` with "5 tickets, 12 points", the focus ring on `DRG-0008`, the three rows still selected, and the toast "Moved 3 tickets to SPRINT-0002, now 12 points".
  4. "Dragging one": the unselected `DRG-0009` lifted alone, with no badge, only its own place faded, the three selected rows unchanged.
  5. "Partly refused": as Dropped, with `DRG-0006` back in the Backlog and the toast "Moved 2 of 3 tickets. DRG-0006 changed elsewhere.".
- [x] **Step 3: Review controls.** Theme: Imago Light, Imago Dark, Retro Light, Retro Dark. Width: Full, 390 px. Faded style: (a) and (b), two fades that each keep the faded rows' text at 4.5:1 or more against the row's background in all four themes, such as (a) the text in a dimmer token with the glyphs and avatar at half opacity, and (b) the text unchanged with a dashed `--accent` outline and a light fill. The panel prints each style's measured text contrast per theme; a style that cannot reach 4.5:1 in every theme is replaced, and the replacement is said in the hand-off. A "Compare to today" switch draws the dragged row's place at today's `opacity: 0.4`, with its measured contrast.
- [x] **Step 4: Check it** in a browser at full width and 390 px in all four themes, with each scenario and each faded style. Write nothing outside the mockup folder. The building agent could not open it (Chrome refused `file://` and a local server was denied); the user opened and approved it on 2026-12-10.
- [x] **Step 5: Commit:** `docs: add the DEV-0089 drag mockup`.

### Testing

- [x] **Unit** · N/A: a document.
- [x] **Feature** · N/A: a document.
- [x] **Verification** · The user approves the mockup, picks the faded style and the badge's color, and the choices are recorded in the spec's Decisions and in this plan's Global constraints before Phase 2 starts.

##### Manual *(covers no VP: the mockup is a design gate)*

1. Open `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0089/mockup/index.html` in a browser.
2. Click each Scenario button in Imago Light at full width. Expect the page each scenario in Task 1 Step 2 describes.
3. Switch Faded style between (a) and (b) on "Dragging 3" in each theme. Expect every printed contrast at 4.5:1 or more.
4. Switch Width to 390 px on "Dragging 3". Expect the badge whole inside the window and no sideways scroll.

## Phase 2: The selection drag

The drag state, the batch placement, the drop and the rows. It ships the whole feature.

### Task 2: Tallies and drag state for several tickets

**Kind:** core (the numbers each heading shows)
**Breaking cases:** a selection of a Backlog ticket and an active sprint ticket dragged over the planned sprint shows the planned sprint gaining both and each source group losing only its own ticket (targets the old toggle, which would add the other group's ticket to a source group); a done ticket in the selection dragged over the Backlog leaves the Backlog's tally without it (targets a tally that lists done tickets the Backlog never shows).

**Files:**

- Modify: `web/src/composables/usePlanningGroups.js`, `web/src/composables/usePlanningDrag.js`, `web/src/composables/usePlanningRowMoves.js`
- Test: `web/tests/usePlanningGroups.test.js`, `web/tests/usePlanningDrag.test.js`

**Interfaces:**

- Consumes: `usePlanningGroups().rowsFor(group): object[]`, `tally(rows): string`, `groupOf(code): object`.
- Produces: `tallyAfter(group: { code: string }, codes: string[], to: string): string`; `usePlanningDrag().begin(code: string, from: string, codes?: string[]): void` (codes default `[code]`); `drag: Ref<{ code: string, from: string, to: string, codes: string[] } | null>`; `isFaded(code: string): boolean`.

- [x] **Step 1: `tallyAfter`.** Replace the body:

  ```js
  // The tally of a group once codes have gone to the group whose code is to: the target lists its rows and every one of
  // the codes it lacks (the Backlog only the open ones), and any other group its rows without the codes.
  const tallyAfter = (group, codes, to) => {
    const rows = rowsFor(group);
    const moving = new Set(codes);
    if (group.code !== to) return tally(rows.filter((t) => !moving.has(t.code)));
    const listed = new Set(rows.map((t) => t.code));
    const joining = tickets.value.filter(
      (t) => moving.has(t.code) && !listed.has(t.code) && (group.code !== BACKLOG.code || isOpen(t)),
    );
    return tally([...rows, ...joining]);
  };
  ```

  In `usePlanningRowMoves.js` `send`, the `told` line calls `tallyAfter(group, [code], group.code)`.
- [x] **Step 2: The drag state.** In `usePlanningDrag.js`: `begin(code, from, codes = [code])` sets `{ code, from, to: from, codes }`; `isFaded(code)` is true while `drag.value` holds two or more codes and `code` is one of them; `shownTally(group, rows)` returns `{ text: tallyAfter(group, current.codes, current.to), would: true }` when a drag is in progress and that text differs from `tally(rows)`, else `{ text: tally(rows), would: false }`. Return `isFaded` and update the JSDoc `@returns`.
- [x] **Step 3: Tests.** In `usePlanningGroups.test.js`, rewrite the cases at lines 166 to 180 to the new arguments with the same expected tallies (a code in the group passes another group's code as `to`; a code outside it passes the group's own code), and add "counts every code: the target gains them and each other group loses its own" with a Backlog code and an active sprint code going to a planned sprint, asserting the three tallies. In `usePlanningDrag.test.js` add "shows the tally after the drop on every group the drag changes", with a two-code drag from two groups. (A case "fades the codes of a selection drag only" was added and then removed at review on 2026-12-10, as outside Testing effort.)
- [x] **Step 4: Run them:**

  ```
  npm --prefix web test -- tests/usePlanningGroups.test.js tests/usePlanningDrag.test.js tests/usePlanningRowMoves.test.js
  ```

  Then make `tallyAfter` add every code to every group, watch the new case fail, and restore it.
- [x] **Step 5: Commit:** `feat(web): count every dragged ticket in the Planning tallies`.

### Task 3: Placing a selection at a drop place

**Kind:** core (the writes of a drop)
**Breaking cases:** `DEV-0001` (active sprint) and `DEV-0006`, `DEV-0007` (Backlog) dropped at index 1 of `SPRINT-0003` (rows `DEV-0004`, `DEV-0005`) send `{ sprint: 'SPRINT-0003', position: 1 }`, then `position: 2`, then `position: 3`, in that order (targets positions computed once before the writes); the second of three writes answering 409 still places the third right after the first (targets a ticket placed after a refused one, which is back in its old group).

**Files:**

- Modify: `web/src/composables/usePlanningBatchMoves.js`, `web/src/composables/usePlanningRowMoves.js`
- Test: `web/tests/usePlanningBatchMoves.test.js`

**Interfaces:**

- Consumes: `usePlanningFilter().placeAmong(code: string, group: { code: string }, rows: object[], index: number): number | null` (the place in the group's planning order of a ticket put at `index` of `rows`, clamped into the ticket's part, null when its part has no other row); `usePlanningFilter().shownRowsFor(group): object[]`; `usePlanningRowMoves().placeText(code: string, group: object): string` ("position 4 of 9 in SPRINT-0003", "position 2 of 3 shown in SPRINT-0003" with a filter on).
- Produces: `usePlanningBatchMoves().moveToPlace(group: { code: string, state: string }, index: number, lead: string): Promise<void>`.

- [x] **Step 1: Export `placeText`.** Add `placeText` to the object `usePlanningRowMoves` returns and to its `@returns`.
- [x] **Step 2: `moveToPlace`.** Add it beside `moveTo`. `within` is whether every selected ticket was already in `group`, read before the writes. A drop that asks for the shown order the group already has sends nothing: placing each ticket after the one before it reaches the right order from any start, but on its way it would write tickets that end where they began, such as a selection already at the top of its group dropped at index 0:

  ```js
  const moveToPlace = (group, index, lead) => {
    if (group.state === 'closed' || !canReorder.value) return Promise.resolve();
    const within = selected.value.every((code) => groupOf(code).code === group.code);
    if (within) {
      const shown = shownRowsFor(group).map((t) => t.code);
      const rest = shown.filter((code) => !isSelected(code));
      const wanted = [...rest.slice(0, index), ...selected.value, ...rest.slice(index)];
      if (wanted.every((code, i) => code === shown[i])) return Promise.resolve();
    }
    return run(
      async (codes, outcome) => {
        const isToBacklog = group.code === backlog.code;
        const chosen = new Set(codes);
        // The rows the drop line was counted among: the group's shown rows without the selection.
        const others = shownRowsFor(group).filter((t) => !chosen.has(t.code));
        // The ticket placed last in each part of the group (open, or done under Done last), which the next one follows.
        const last = new Map();
        for (const [i, code] of codes.entries()) {
          progress.value = { done: i + 1, total: codes.length };
          const card = cardOf(code);
          if (!card || !isShown(code)) continue;
          const isDone = isResolved(card.column);
          if (isToBacklog && isDone) {
            const from = groupOf(code);
            const saved = await write(code, { sprint: '' }, outcome);
            if (saved) outcome.home.push({ code, from, hash: saved.hash });
            continue;
          }
          const part = sort.doneLast && isDone;
          const whole = rowsFor(group).filter((t) => t.code !== code);
          const after = whole.findIndex((t) => t.code === last.get(part));
          const position = after >= 0 ? after + 1 : placeAmong(code, group, others, index);
          const isInGroup = groupOf(code).code === group.code;
          if (isInGroup && (position === null || rowsFor(group).findIndex((t) => t.code === code) === position)) {
            outcome.stayed.push(code);
            last.set(part, code);
            continue;
          }
          const fields = isInGroup ? { position } : { sprint: isToBacklog ? '' : group.code };
          if (!isInGroup && position !== null) fields.position = position;
          if (await write(code, fields, outcome)) last.set(part, code);
        }
      },
      { group, lead, within },
    );
  };
  ```

  A refused ticket is not recorded in `last`, so the next ticket follows the last one placed. `rowsFor(group)` is read again for each ticket because `saveEdit` previews each move on the card at once. `isSelected` comes from the `usePlanningSelection()` call the file already makes.
- [x] **Step 3: The drop's report.** In `run`, when `context.lead` is set:
  - No toast and no announcement when `moved` and `refused` are both empty.
  - With a refusal, the toast and the announcement are the existing summary, with `done` counting `moved` and `stayed`, as `toEdge` counts them: "Moved 2 of 3 tickets. DRG-0006 changed elsewhere.".
  - With no refusal and `within` true, the toast is `Moved ${count(n, 'ticket')} to position ${p} in ${nameOf(group)}`, where `n` counts `moved` and `stayed` and `p` is 1 plus the index in `rowsFor(group)` of the first of the selected codes, in page order, that is in `group`.
  - With no refusal and `within` false, the toast is the existing Move to sprint text with `n` in place of `moved.length`: "Moved 3 tickets to SPRINT-0002, now 12 points", "Moved 3 tickets to the backlog", with the done-ticket sentence and Undo when `home` is not empty.
  - With no refusal, the announcement is `${count(m, 'ticket')} moved to ${placeText(first, group)}`, where `first` is the first of the selected codes, in page order, still listed in `group` and `m` counts `moved` and `stayed` without `home`, followed by the toast's done-ticket sentence when `home` is not empty; when no ticket is listed in `group`, the announcement is the toast's text.
  - `restoreFocus` takes `context.lead` and, when it is set, focuses that row first, then the rows of the batch, then the chevron of the first ticket's group, skipping the element that had focus before.
- [x] **Step 4: Tests.** In `web/tests/usePlanningBatchMoves.test.js` add `describe('dropping the selection at a place')` with the file's `seed()` (Backlog `DEV-0006`, `DEV-0007`, `DEV-0014`, `DEV-0015`; `SPRINT-0003` holding `DEV-0004`, `DEV-0005`; active `SPRINT-0002` holding `DEV-0001`, `DEV-0002`, `DEV-0003` and `DEV-0013`, the last two done):
  - "places tickets from two groups together in page order": select `DEV-0001`, `DEV-0006`, `DEV-0007`; `moveToPlace(group('SPRINT-0003'), 1, 'DEV-0007')`; `editTicket` called three times in order with `sprint: 'SPRINT-0003'` and positions 1, 2 and 3; the toast "Moved 3 tickets to SPRINT-0003, now 12 points" (`DEV-0005` 2, `DEV-0004` none, `DEV-0001` 5, `DEV-0006` 4, `DEV-0007` 1); the announcement "3 tickets moved to position 2 of 5 in SPRINT-0003".
  - "reorders tickets within their group": select `DEV-0006` and `DEV-0014`, drop at index 2 of the Backlog (after `DEV-0015` among the unselected `DEV-0007`, `DEV-0015`); two writes with `{ position }` alone; the toast "Moved 2 tickets to position 3 in the backlog".
  - "sends nothing when the drop leaves every ticket in place": select `DEV-0006` and `DEV-0007`, the first two Backlog rows, and `moveToPlace(group('backlog'), 0, 'DEV-0006')`; `editTicket` not called; no toast.
  - "places the next ticket after the last one placed when a write between them is refused": three tickets, the second answering 409 with `getTicket` returning a different title; the third written right after the first; the toast "Moved 2 of 3 tickets. DEV-0006 changed elsewhere."; all three selected.
- [x] **Step 5: Run them:**

  ```
  npm --prefix web test -- tests/usePlanningBatchMoves.test.js tests/usePlanningRowMoves.test.js
  ```

  Then make every ticket take `placeAmong(code, group, others, index)` in place of the place after the last one, watch the first case fail, and restore it; then remove the `within` guard, watch the unchanged case fail, and restore it.
- [x] **Step 6: Commit:** `feat(web): place a selection of Planning rows at a drop place`.

### Task 4: Dragging a selection

**Kind:** core (the drop index decides every position)
**Breaking cases:** a drop line below the first of two selected rows that are both in the target list counts neither (targets an index counted among every row). (A second case, the only selected row running the one-row path, was dropped at review on 2026-12-10: a selection of one differs from one row only in the sorted note's wording.)

**Files:**

- Modify: `web/src/composables/usePlanningSortable.js`
- Test: `web/tests/usePlanningSortable.test.js`

**Interfaces:**

- Consumes: `usePlanningSelection()` returning `selected: ComputedRef<string[]>` (page order), `count: ComputedRef<number>`, `isSelected(code: string): boolean`; `usePlanningBatchMoves()` returning `moveToPlace(group, index, lead): Promise<void>` and `moveTo(group): Promise<void>`; `usePlanningDrag()` returning `begin(code, from, codes?)`, `drag`.
- Produces: no new export.

- [x] **Step 1: Start.** In `onStart`, after `showOrigin` and `hold()`, read the dragged code; when `isSelected(code)` and `count.value > 1`, call `begin(code, e.from.dataset.group, selected.value.slice())`, else `begin(code, e.from.dataset.group)`. While `!canReorder.value`, announce "Sorted by ${sortName.value}. Drop the tickets on another group to move them." for a selection drag and today's sentence for one row.
- [x] **Step 2: Drop.** At the top of `drop`, read `const codes = drag.value?.codes ?? []` before `end()`. For two or more codes, after putting the node back and calling `end()` as today:

  ```js
  const chosen = new Set(codes);
  // The drop line's place among the rows that stay where they are: the dragged row counts, the other selected rows do not.
  const index = rows.filter((el) => el === e.item || !chosen.has(el.dataset.code)).indexOf(e.item);
  const group = groupsInOrder().find((g) => g.code === e.to.dataset.group);
  if (!group) return;
  if (canReorder.value) return moveToPlace(group, index, code);
  if (codes.every((c) => groupOf(c).code === group.code)) return;
  return moveTo(group);
  ```

  `rows` is read with `rowsOf(e.to)` before the node is put back, as today. One code keeps today's path unchanged.
- [x] **Step 3: Tests.** In `web/tests/usePlanningSortable.test.js`: the expectation at line 140 gains `codes: ['DEV-0001']`; add "starts a selection drag from a selected row of a selection of two" (the drag's `codes` are the selection in page order) and "counts the drop index among the unselected rows" (two selected rows in the target list above the dropped node, `moveToPlace` called with the index that leaves them out). Mock `usePlanningBatchMoves` as line 24 mocks `usePlanningRowMoves`, with a hoisted `{ moveToPlace: vi.fn(), moveTo: vi.fn(), isBusy: ref(false) }`, since `usePlanningSortable` also reads `isBusy`; select rows through the real `usePlanningSelection`.
- [x] **Step 4: Run them:**

  ```
  npm --prefix web test -- tests/usePlanningSortable.test.js
  ```

- [x] **Step 5: Commit:** `feat(web): drag a selection of Planning rows`.

### Task 5: The count badge and the faded rows

**Kind:** peripheral (markup and styles)
**Breaking cases:** the badge in the lifted copy from the first frame of the drag (targets a badge rendered by Vue after SortableJS has cloned the row); the faded rows' text contrast in Retro Dark (targets a fade checked in one theme).

**Files:**

- Modify: `web/src/components/planning/PlanningRow.vue`, `web/src/components/planning/PlanningRows.vue`, `web/src/composables/usePlanningSortable.js` (`showOrigin`)

**Interfaces:**

- Consumes: `usePlanningDrag().isFaded(code: string): boolean`; `usePlanningSelection()` returning `count: ComputedRef<number>`; `usePlanningRowSelect(code, isSelectable).isSelected: ComputedRef<boolean>`.
- Produces: no new export.

- [x] **Step 1: The row.** In `PlanningRow.vue`, add `planning-row-faded` to the root `Flex`'s class list while `isFaded(ticket.code)` holds, and render, while `select.isSelected.value` and `count.value > 1`, a `Badge` with `color="primary"`, `variant="solid"`, class `planning-row-count`, `data-planning-row-count`, `aria-hidden="true"` and the count as its text. `.planning-row-count` is `display: none`, positioned `absolute` at `top: -9px; right: -6px` of the row (the row takes `position: relative`), 22 px high, at least 22 px wide, radius 11 px, font size `var(--fs-xs)`, with `box-shadow: 0 0 0 2px var(--surface)`. `.planning-row-faded` takes faded style (a) as the Global constraints give it, with no transition under `prefers-reduced-motion: reduce`. To reach the avatar's root and the status dot, put a `data-` attribute on the child in the row's template, as `PlanningRows.vue` reaches the row through `[data-planning-row]`; never write another component's class, and add no lint suppression. The approved look is in `docs/dev/in-progress/DEV-0089/mockup/styles/mockup.css`, lines 167 to 187 (`body[data-fade="a"]` rules and `.row-count`), with the mockup's class names standing for the row's parts. SortableJS 1.15.7 clones the row for the lifted copy in `_appendGhost` before the `start` event (`node_modules/sortablejs/modular/sortable.esm.js` line 1418), so the badge has to be in the row before the drag starts; it is, since it is rendered whenever the row is selected with another.
- [x] **Step 2: The list and the origin.** In `PlanningRows.vue`, drop `opacity: 0.4` from `.planning-rows-origin`, add `.planning-rows-lifted :deep([data-planning-row-count])` showing the badge (`display: inline-flex`), and make `.planning-rows-lifted > [data-planning-row]` 48 px narrower than the list (`width: calc(100% - 48px)`) beside its existing transform. The origin is a clone `usePlanningSortable.showOrigin` makes before Vue redraws, so it takes faded style (a) through the row's own rule: `showOrigin` marks the clone's `[data-planning-row]` element the way the row's faded rule matches (the class or a `data-` attribute that rule also matches), so the style's declarations are written once, in `PlanningRow.vue`.
- [x] **Step 3: Check in a real browser** with `make build` and `diskette serve` in the foreground on the demo project from the User Testing Guide: the lifted row's badge, the faded rows and the drop line in all four themes, at 1440 px and at 390 px with touch emulation, with reduced motion on and off; the badge absent from the accessibility tree; the faded text's contrast measured in the browser's tools. Stop the server with Ctrl+C. Checked on 2026-12-10 at 1528 px in all four themes, with the one-row drag, the contrast (5.92:1 Imago Light, 5.85:1 Retro Dark) and the badge hidden from the accessibility tree; 390 px, touch and reduced motion were checked in the guide rehearsal on 2026-12-10, in a frame 390 px wide with touch pointer events, and the fade has no transition to remove.
- [x] **Step 4: Commit:** `feat(web): show the selection count and fade the selected rows during a drag`.

### Testing

- [x] **Unit** · `web/tests/usePlanningGroups.test.js`, `web/tests/usePlanningDrag.test.js`, `web/tests/usePlanningBatchMoves.test.js`, `web/tests/usePlanningSortable.test.js`: the several-code tallies, the drop's write order and fields, the unchanged drop, a refusal in the middle, the drop index.
- [x] **Feature** · N/A: Testing effort adds no component test; the User Testing Guide drives the page.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 and VP-5; tick only after each Verified when holds (use the `verification` skill). Verified on 2026-12-10 through the guide rehearsal and its re-drives, with the requests logged from the page, and the four unit test files (102 passed):
  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-1)
  - AC-5: pass (VP-2)
  - AC-6: pass (VP-3)
  - AC-7: pass (VP-3)
  - AC-8: pass (VP-3)
  - AC-9: pass (VP-3)
  - AC-10: pass (VP-3)
  - AC-11: pass (VP-1)
  - AC-12: pass (VP-5)
  - AC-13: pass (VP-5)
  - AC-14: pass (VP-3)
  - AC-15: pass (VP-3)
  - AC-16: pass (VP-4)
  - AC-17: pass (VP-4)
  - AC-18: pass (VP-1), with touch pointer events sent from script
  - AC-19: pass (VP-1)
  - AC-20: pass (VP-1)
  - AC-21: pass (VP-5), by the unit tests "follows write access" and "is disabled from the start for a reader"; a viewer in the browser needs a second device, since the server lets its own machine write

##### Manual *(covers VP-1, VP-2, VP-3, VP-4 and VP-5)*

1. Run `make build` in `/storage/development/lioneil/diskette`, run `/tmp/claude-1000/s/800057509092/scratchpad/drag-demo-seed.sh` (the script in the User Testing Guide's Setup step 2), and serve the demo in the foreground with `/storage/development/lioneil/diskette/diskette serve --port 8791` in `/tmp/claude-1000/s/800057509092/scratchpad/drag-demo`. Open `http://127.0.0.1:8791/planning` at 1440 px.
2. Tick `DRG-0002`, `DRG-0006` and `DRG-0008`, drag `DRG-0008` over Next between `DRG-0004` and `DRG-0005`, and hold. Expect the badge reading 3, the faded rows, and the headings "2 tickets, 5 points" (Now), "5 tickets, 12 points" (Next), "4 tickets, 19 points" (Backlog).
3. Let go. Expect Next to read `DRG-0004`, `DRG-0002`, `DRG-0006`, `DRG-0008`, `DRG-0005`, the toast "Moved 3 tickets to SPRINT-0002, now 12 points", the live region "3 tickets moved to position 2 of 5 in SPRINT-0002", and focus on `DRG-0008`; the network panel shows three PATCH requests in that order.
4. Drag `DRG-0006` below `DRG-0005` and let go. Expect the toast "Moved 3 tickets to position 3 in SPRINT-0002". Drag `DRG-0002` and let go in the same place. Expect no request and no toast.
5. Drag the unselected `DRG-0009` into Now. Expect it alone moved and the selection kept.
6. Choose Priority in the Sort menu, drag `DRG-0008` and let go over the Backlog. Expect the sorted note read out and "Moved 3 tickets to the backlog". Choose Planning order again.
7. With the three tickets back in the Backlog, block `*/api/v1/events*` in the browser's network tools, run `/storage/development/lioneil/diskette/diskette edit DRG-0006 --title "Changed from the terminal"` in the demo folder, and drop the selection into Next. Expect `DRG-0002` and `DRG-0008` in Next, `DRG-0006` back in the Backlog with its new title, and the toast "Moved 2 of 3 tickets. DRG-0006 changed elsewhere.". Unblock the events.
8. In Imago Dark, Retro Light and Retro Dark, with reduced motion on, and at 390 px with touch emulation, drag a selected row and hold. Expect the badge, the faded rows with text at 4.5:1 or more, and no transition under reduced motion. Let go below the selection's own last row, where the drop changes nothing.
9. Stop the server, serve the demo with `--host 0.0.0.0 --port 8792`, and open the machine's LAN address on port 8792. Expect no checkbox and no drag.
10. Cleanup: stop the server with Ctrl+C.

## Phase 3: Review follow-ups

The whole-ticket review's fixes (commit `6a435954`), Escape cancelling a drag, and the lifted copy's width, which the user decided at review on 2026-12-10. It ships with Phase 2.

### Task 6: Escape cancels a drag

**Kind:** peripheral (a key that ends a drag; the drop's writes are unchanged)
**Breaking cases:** Escape after the drop line has moved into another group (targets a cancel that still writes the line's place); releasing the mouse on the dragged row's own title after Escape (targets the click the release would send, which opens the drawer); Escape during a selection drag (targets the selection's own Escape listener, which clears it).

**Files:**

- Modify: `web/src/composables/usePlanningSortable.js`, `web/src/composables/usePlanningSelectionKeys.js`, `web/src/composables/useShortcutTable.js`

**Interfaces:**

- Consumes: `usePlanningDrag().drag` (`{ code, from, to, codes } | null`, non-null for the length of a drag); SortableJS 1.15.7 ends its drag in `_onDrop`, which it listens for on the document as `pointerup` when its `supportPointer` option is on, else `mouseup` and `touchend` (`node_modules/sortablejs/modular/sortable.esm.js` lines 1313 to 1318).
- Produces: no new export.

- [x] **Step 1: Prove the cancel on the pinned SortableJS.** In the browser, during a drag, dispatch the event `_onDrop` listens for on `document` and confirm that `onEnd` runs and that the real mouse release afterward starts and drops nothing. Record which event and how in the report.
- [x] **Step 2: Cancel.** In `usePlanningSortable.js`, `onStart` adds a `keydown` listener on `window` in the capture phase, removed in `onEnd` and in `destroy`. On `Escape` (and not `isComposing`) it calls `preventDefault()` and `stopImmediatePropagation()`, marks the drag cancelled, and dispatches the drop event from Step 1 on `document`. `drop` checks the mark first: it removes the origin, puts the dragged node back where Vue rendered it as it does today, calls `end()`, clears the mark and returns with no write and no announcement. Built with a one-shot click swallow after a cancel, since a release on the dragged row's own title would open the drawer; the release event follows the instance's `supportPointer` option (`pointerup`, else `mouseup`), and the swallow runs after SortableJS's own click guard and is disarmed on the tick after the next release.
- [x] **Step 3: The selection keeps.** `usePlanningSelectionKeys.js` `onEscape` registers on the window's capture phase when the page mounts, so it runs before the drag's listener; it returns early while `usePlanningDrag().drag.value` is not null, leaving Escape to the drag.
- [x] **Step 4: The shortcut row.** In `useShortcutTable.js`, the `planning` group gains `{ keys: ['Esc'], label: 'Cancel a drag', write: true }` after the Alt row, with a comment that the drag's own listener handles the key, as the selection's Esc row says.
- [x] **Step 5: Check in a real browser** on the demo project: Escape during a selection drag over another group and during a one-row drag; the rows back, no request in the network panel, the selection kept, no drawer opened on the release, including a release on the dragged row's own title; the shortcuts modal (`?`) showing "Cancel a drag".
- [x] **Step 6: Commit:** `feat(web): cancel a Planning drag with Escape`.

### Task 7: The lifted copy's width and long comment lines

**Kind:** peripheral (styles and comments)
**Breaking cases:** a list 580 px wide (targets a narrowing that still turns the lifted copy into three lines over one-line rows); a list 390 px wide (targets a badge clipped by the window).

**Files:**

- Modify: `web/src/components/planning/PlanningRows.vue`, and the files named in Step 2

- [x] **Step 1: Narrow on phones only.** The row takes its three-line layout from `@container planning-row (width < 560px)` in `PlanningRow.vue`. Apply the lifted copy's `width: calc(100% - 48px)` only while the list's rows are narrower than 560 px, for example by making `.planning-rows` an inline-size container and wrapping the width rule in a container query on it; SortableJS appends the lifted copy inside the list (`fallbackOnBody` is off), so the query sees the list. Built with the query on the lifted copy itself (`.planning-rows-lifted` is the container, its row the target): SortableJS gives the lifted copy the row's width, 16 px under the list's content width, so a query on the list disagreed with the row's own three-line switch. Check the page at a window where the list is 580 px wide (lifted copy full width and one line, badge inside the window) and at 390 px (narrowed, badge inside the window).
- [x] **Step 2: Comment lines.** (`PlanningRow.vue` lines 29 and 30 are on `main`, so they stay.) Wrap the comment lines past 120 columns that this branch wrote: `web/src/composables/usePlanningRowSelect.js` line 25, `web/src/components/images/Avatar.vue` line 19, and `web/src/components/planning/PlanningRow.vue` lines 29 and 30 when `git blame` shows this branch wrote them.
- [x] **Step 3: Commit:** `fix(web): narrow the lifted Planning row on phones only`.

### Testing

- [x] **Unit** · N/A: Testing effort adds no test for a key on a drag or a width rule.
- [x] **Feature** · N/A: the User Testing Guide drives the page.
- [x] **Verification** · Spec VP-6, and VP-1 for the widths; tick only after each Verified when holds (use the `verification` skill). Verified on 2026-12-10 in the guide rehearsal, with the requests logged from the page: no write after Escape on a selection drag or a one-row drag; the lifted row 654 px with the width rule and without it in a 720 px frame, and 48 px under the rows in a 390 px frame:
  - AC-22: pass (VP-6)
  - AC-23: pass (VP-6)
  - AC-24: pass (VP-6)

##### Manual *(covers VP-6, and VP-1 for the widths)*

1. Serve the demo as the User Testing Guide's Setup gives it: `make build` in `/storage/development/lioneil/diskette`, `sh /tmp/claude-1000/s/800057509092/scratchpad/drag-demo-seed.sh`, then `/storage/development/lioneil/diskette/diskette serve --port 8791` in `/tmp/claude-1000/s/800057509092/scratchpad/drag-demo`. Open `http://127.0.0.1:8791/planning`.
2. Tick `DRG-0002`, `DRG-0006` and `DRG-0008`, drag `DRG-0008` over Next, hold, and press Escape. Expect every row back, no faded row, no badge, the bar "3 selected · 9 points" and no request. Release the mouse on `DRG-0008`'s title. Expect no drawer.
3. Drag the unselected `DRG-0010` over Now, hold, press Escape and release. Expect `DRG-0010` still in the Backlog and no toast.
4. Press `?`. Expect "Cancel a drag" with Esc under On the Planning page. Close the modal.
5. At a window where the list is about 580 px wide, drag `DRG-0008` and hold. Expect the lifted copy as wide as the rows, on one line, with its badge inside the window. Press Escape. At 390 px, do the same. Expect it narrower, on three lines, the badge inside the window.
6. Cleanup: stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-12-10: driven once, 5 steps corrected and re-driven.*
*Needs you: starting the server (Setup step 3).*

The rehearsal drove every drag with pointer events sent from script, in a frame of a set width, since the browser it used could not hold a mouse button or resize its window; your run is the first with a real mouse.

The guide covers dragging a selection of Planning rows on a demo project: the lift, the tallies, the drop into another group and within a group, a drop that changes nothing, a one-row drag beside a selection, sorted rows, a phone width and a viewer.

### Setup

1. Already run on 2026-12-10 at the branch head. To build again, run in `/storage/development/lioneil/diskette`:

   ```
   make build
   ```

2. Already run on 2026-12-10: the script is saved at `/tmp/claude-1000/s/800057509092/scratchpad/drag-demo-seed.sh` and the demo is seeded. Run it again with `sh` to start over. It makes the demo project at `/tmp/claude-1000/s/800057509092/scratchpad/drag-demo` from scratch each time:

   ```
   #!/bin/sh
   set -e
   bin=/storage/development/lioneil/diskette/diskette
   demo=/tmp/claude-1000/s/800057509092/scratchpad/drag-demo
   rm -rf "$demo"
   mkdir -p "$demo"
   cd "$demo"
   $bin init --key DRG --name Drag
   $bin sprint new "Now"
   $bin sprint new "Next"
   $bin new "Active open" --points 3 --sprint SPRINT-0001 --column todo
   $bin new "Active in progress" --points 5 --sprint SPRINT-0001 --column in-progress
   $bin new "Active done" --points 2 --sprint SPRINT-0001 --column done
   $bin new "Next first" --points 2 --sprint SPRINT-0002
   $bin new "Next last" --points 1 --sprint SPRINT-0002
   $bin new "Backlog three" --points 3
   $bin new "Backlog five" --points 5
   $bin new "Backlog one" --points 1
   $bin new "Backlog eight" --points 8
   $bin new "Backlog two" --points 2
   $bin new "Backlog four" --points 4
   $bin sprint start SPRINT-0001
   ```

3. Serve it in the foreground. Run in `/tmp/claude-1000/s/800057509092/scratchpad/drag-demo`:

   ```
   /storage/development/lioneil/diskette/diskette serve --port 8791
   ```

   Open `http://127.0.0.1:8791/planning` in a window wider than 760 px.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5 and VP-6)*

1. Tick the checkboxes of `DRG-0002` (Now), `DRG-0006` and `DRG-0008` (Backlog). Expect the bar "3 selected · 9 points".
2. Press on the title of `DRG-0008` and drag it slowly over Next, between `DRG-0004` and `DRG-0005`, without letting go. Expect the lifted row with a badge reading 3; `DRG-0002`, `DRG-0006` and the place `DRG-0008` left faded with readable text; the drop line between `DRG-0004` and `DRG-0005`.
3. Still holding, read the headings. Expect Now "2 tickets, 5 points", Next "5 tickets, 12 points" and Backlog "4 tickets, 19 points", each in its would-be style.
4. Let go. Expect Next to read `DRG-0004`, `DRG-0002`, `DRG-0006`, `DRG-0008`, `DRG-0005`; the toast "Moved 3 tickets to SPRINT-0002, now 12 points"; focus on `DRG-0008`; the bar still "3 selected · 9 points".
5. Drag `DRG-0006` below `DRG-0005` in Next and let go. Expect Next to read `DRG-0004`, `DRG-0005`, `DRG-0002`, `DRG-0006`, `DRG-0008` and the toast "Moved 3 tickets to position 3 in SPRINT-0002".
6. Drag `DRG-0002` over the Backlog and hold, then press Escape. Expect the drag to end with every row where it was, no faded row and no badge, and the bar still "3 selected · 9 points". Release the mouse on `DRG-0002`'s title. Expect no drawer and no toast.
7. Drag the unselected `DRG-0010` over Now and hold, press Escape, then release. Expect `DRG-0010` still in the Backlog and no toast. Open Keyboard shortcuts from the header and expect "Cancel a drag" with Esc under On the Planning page; close the modal.
8. Press on `DRG-0002`, move it a few pixels without leaving its row, and let go. Expect no toast and no change.
9. Drag the unselected `DRG-0009` from the Backlog into Now and let go. Expect it to move alone with no badge during the drag, the toast "Added DRG-0009 to the active sprint SPRINT-0001, now 13 points", and the bar still "3 selected · 9 points".
10. Choose Priority in the Sort menu. Press on `DRG-0008` in Next and start dragging. Expect the live region, or a screen reader, to read "Sorted by Priority. Drop the tickets on another group to move them.". Let go over the Backlog. Expect the three tickets in the Backlog and the toast "Moved 3 tickets to the backlog".
11. Drag `DRG-0006` and let go inside the Backlog. Expect no toast and no change.
12. Choose Planning order in the Sort menu again.
13. Switch the theme to Dark. Press on `DRG-0008`, now at the bottom of the Backlog, drag it over Next and hold. Expect the badge reading 3 and the faded rows with readable text. Press Escape, then let go. Expect no toast and no change. Do the same in Retro Light and in Retro Dark, then switch back to Light.
14. Resize to 390 px with touch emulation on. Touch and hold `DRG-0008` for a quarter of a second, then drag it over Next and let go; a touch held still for half a second ticks or unticks the row in place of a drag. Expect the selection to lift with its badge and move into Next, and no sideways scroll.
15. Resize back to full width and turn touch emulation off.
16. Press Escape to clear the selection.

### Checked for you

The rehearsal drove or read these, since they need a blocked request, a second device or a system setting:

- A refusal in the middle of a drop: with the page's live updates stopped so it cannot hear the change, `DRG-0002`, `DRG-0006` and `DRG-0008` selected, `diskette edit DRG-0006 --title "Changed from the terminal"` run in the demo folder, and the selection dropped into Next. Seen on 2026-12-10: `DRG-0002` and `DRG-0008` in Next, `DRG-0006` back in the Backlog with its new title, the toast "Moved 2 of 3 tickets. DRG-0006 changed elsewhere." and all three still selected.
- A viewer: the server lets every request from its own machine write (`canWrite` in `internal/httpserver/server.go`), so a viewer needs a second device. The drag's `disabled` option, `!canWrite.value || isBusy.value`, is unchanged by this work, and the unit tests "follows write access" and "is disabled from the start for a reader" in `web/tests/usePlanningSortable.test.js` cover it.
- Reduced motion: the faded rows change with no transition (0 s), so they look the same with reduced motion on or off; the board's reduced-motion rule also cuts every transition to 1 ms.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the demo project. Run in any folder:

   ```
   rm -rf /tmp/claude-1000/s/800057509092/scratchpad/drag-demo
   ```
