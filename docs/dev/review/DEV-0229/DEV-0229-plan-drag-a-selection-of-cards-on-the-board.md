# Drag a selection of cards on the board

**Goal:** dragging one selected card moves the whole selection to the lane, and in Planning order to the exact place, it is dropped in.

**Architecture:** SortableJS keeps dragging the one card under the pointer. A shared drag state tells the other selected cards to fade. The drop runs a batch through `useBoardBatchMoves`, which gets a move to a place beside its move to a lane.

**Tech stack:** Vue 3, SortableJS 1.15.7. No new dependency, and no server change.

## Global constraints

- The approved look is `progress/mockup/index.html` with "Lifted card (b)" and "Drop place (a)". Any other visible change is a regression.
- The initial JavaScript budget is 153,600 bytes and only 261 of them are free. If the build goes over, trim code this work adds or changes; never raise the budget.
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes. `tdd: off`.
- Never run a build of this branch inside this repository, and never overwrite `./diskette`.

## Code grounding

- Create: `web/src/composables/useBoardDrag.js`: the codes of the selection being dragged, at module level, with `begin(codes)`, `end()` and `isFaded(code)`.
  - Reuse: mirrors `usePlanningDrag.js`, which cannot serve here because it tracks groups and their tallies.
- Modify: `web/src/composables/useLaneSortable.js`: `onStart` begins the drag state when the dragged card is selected with others; `onMove` lets a selection pass where an epic alone is refused; `drop` runs the batch; `forceFallback: true`; the animation follows reduced motion; disabled while a batch runs; `destroy` also ends the drag state.
  - Reuse: `useBoardSelection`, `useBoardBatchMoves`, `useMediaQuery` as `useLaneScroll.js` uses it, and the `[canWrite, isBusy]` watcher of `usePlanningSortable.js`.
  - `visible` leaves out SortableJS's lifted copy, as `rowsOf` in `usePlanningSortable.js` does.
- Modify: `web/src/composables/useBoardBatchMoves.js`: `moveTo(column, lead)` and the new `moveToPlace(column, neighbors, lead)`.
  - Reuse: `useDropPosition`, `useBoardBatch.run`, `useTicketWrites.move` with `isSilent`, and `summary`.
- Modify: `web/src/composables/useCardSelect.js`: `count` and `hasOthers`, as `usePlanningRowSelect.js` returns them.
- Modify: `web/src/components/board/KanbanCard.vue`: the faded class on the `Sheet`, `faded` on `Avatar`, the count `Badge` (`color="primary"`, `variant="solid"`, `aria-hidden`), and the lifted styles.
  - Tier and composition: molecule, made of the atoms it has today.
  - Classes: `kanban-card-faded` and `kanban-card-count`, each searched in `web/src` first.
- Props, events, storage, icons, shared defaults: none change. `moveTo`'s second argument is optional, so `useBoardSelectionBar.js` and `useBoardSelectionMenu.js` stay as they are.
- Tests: `web/tests/useLaneSortable.test.js` and `useBoardBatchMoves.test.js` stay green, with a changed expectation only where the behavior changed on purpose. One case is added to `useBoardBatchMoves.test.js` for the order `moveToPlace` writes among hidden cards, since the placement is tricky and wrong order would be saved to disk.
- Layers: only the board changes. `diskette move` and its route already do the move.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-4, AC-7, AC-11, AC-13 to AC-17 | VP-1, VP-2, VP-4 | Task 1, guide steps 2, 3, 5 |
| US-2 | AC-1, AC-2 | VP-1 | Task 1, guide step 2 |
| US-3 | AC-3, AC-5, AC-6 | VP-1, VP-2 | Task 1, `web/tests/useBoardBatchMoves.test.js`, guide steps 2, 4, 5 |
| US-4 | AC-8 | VP-3 | Task 1, guide step 6 |
| US-5 | AC-9 | VP-1 | Task 1, guide step 3 |
| US-6 | AC-7, AC-10, AC-12 | VP-1, VP-2 | Task 1, guide step 2 |

## Phase 1: drag the selection

### Task 1: drag, place and draw the selection

**Kind:** core (the drop writes the order of a lane)
**Breaking cases:** a filter hides a card between the drop place and its neighbor (targets a position counted among the shown cards only); a selection whose cards are both above and below the drop place in the same lane (targets a position that shifts as each card is moved); a second drag right after the first (targets state left from the first)

**Interfaces:**

```js
useBoardDrag() // { begin(codes: string[]), end(), isFaded(code: string): boolean }
moveTo(column, lead = undefined) // lead: the code that takes the focus after
moveToPlace(column, { after, before }, lead)
// after, before: the nearest shown cards around the drop place that are NOT selected, or null
```

**The placement**, for each selected code in board order:

1. `position = dropPosition(lane, code, last ? { after: last } : { after, before })`, where `lane` is every code of the column in manual order, read again for each card, and `last` is the card placed before it.
2. When the card is in the column and `lane.indexOf(code) === position`, it is left where it is and counted as placed, with no request.
3. Otherwise `move(code, column, position, false, '', { isSilent: true })`. A refused card does not become `last`.

Before the batch, when every selected card is in the column and the shown order would not change, `moveToPlace` returns without a request, as `moveToPlace` in `usePlanningBatchMoves.js` does. The toast counts moved and already placed cards together.

**The drop**, in this order, after the card is put back where Vue rendered it:

1. Same lane and same index: nothing.
2. Same lane with another sort: the refusal toast.
3. A selection: `moveToPlace` in manual order, else `moveTo`.
4. One card: as today.

**The lifted copy.** SortableJS sets `opacity: 0.8` and its own `transform` inline on the copied list item, so the item's rotation in today's CSS has no effect on it.

- The rotation goes on the `.kanban-card` inside it.
- The two cards behind are the item's `::before` and `::after` with the same rotation, offset by 5 px and 10 px, in `--accent-soft` with a 1 px `--accent` border, under the card.
- They show only on a copy that holds a count. The copy is opaque, as in the mockup.
- The count is `display: none` except on the lifted copy: 22 px, 9 px above and 7 px past the card's top right corner, with a 2 px `--surface` ring.

- [x] **Step 1:** Add `useBoardDrag`, `moveToPlace` with its test, and the `lead` argument.
- [x] **Step 2:** Change `useLaneSortable`, `useCardSelect` and `KanbanCard`.
- [x] **Step 3:** Drive it in Chrome and commit.

### Testing

- [x] **Unit** · `web/tests/useBoardBatchMoves.test.js`: the order written among hidden cards.
- [x] **Feature** · N/A: the server is unchanged, and the drag is driven in a real browser.
- [x] **Verification** · Spec VP-1 to VP-4. Driven in Chrome with mouse and touch on 2026-12-28 by the build, the review and the rehearsal, and in Firefox by the review. The 409 of AC-8 and the viewer of AC-14 were simulated in the browser's requests.

##### Manual *(covers VP-1 to VP-4)*

The User Testing Guide's steps, and a script for the themes, the contrast, touch and the viewer.

## User Testing Guide

*Rehearsed 2026-12-28: driven once, 2 steps corrected and re-driven.*

*Needs you: nothing.*

**Setup, already run.** The project is in `/tmp/claude-1000/s/804230398688/scratchpad/drag-selection/project`, with the built binary beside it. To start over, stop the board and run:

```
/tmp/claude-1000/s/804230398688/scratchpad/drag-selection/setup.sh
```

Every command below runs in a terminal that was prepared like this:

```
cd /tmp/claude-1000/s/804230398688/scratchpad/drag-selection/project
export XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/drag-selection/config
```

Start the board in one such terminal and leave it running. It prints `serving Inkwell at http://localhost:7795`. Stop it with Ctrl+C when you are done.

```
../diskette serve --port 7795
```

Open `http://127.0.0.1:7795/board`. The steps start from **Planning order**, no filter and no epic cards. Your browser may keep other choices for this address, so set those back first. Do the steps in order.

1. Ctrl+click **INK-0002** (Backlog) and **INK-0005** (Todo), then drag INK-0005 into **In progress** and drop it between INK-0007 and INK-0008.

   Expected: while you hold it, the card is a stack with a 2 on it and INK-0002 fades in Backlog. After the drop, In progress lists INK-0007, INK-0002, INK-0005, INK-0008, a toast reads "Moved 2 tickets to In progress", and the bar still reads "2 selected · 6 points".

2. In a second prepared terminal, run:

   ```
   ../diskette list
   ```

   Expected: the four `in-progress` rows come in the order INK-0007, INK-0002, INK-0005, INK-0008.

3. Drag **INK-0006** (Todo, not selected) into **Review**.

   Expected: one card with no count is lifted, a toast reads "Moved INK-0006 to review", and the bar still reads "2 selected · 6 points".

4. Drag **INK-0002** over the Todo column, bring it back to the place you lifted it from, and release.

   Expected: nothing moves and no new toast shows.

5. Hold **INK-0002**, move it a little, press Escape while still holding, then release where you lifted it.

   Expected: the bar still reads "2 selected · 6 points" after Escape, the stack still shows 2, and the release moves nothing.

6. In the toolbar's sort menu choose **Priority**, then drag **INK-0005** to the top of In progress. Afterward choose **Planning order** again.

   Expected: a toast reads "Switch to Planning order to reorder" and no card moves.

7. Press Ctrl+, and turn on **Board**, **Show epics on the board**. Close Settings, Ctrl+click the epic **INK-0010** (Backlog), then drag **INK-0002** into **Review**.

   Expected: a toast reads "Moved 2 of 3 tickets. INK-0010 follows its tickets." INK-0002 and INK-0005 are in Review, INK-0010 is back in Backlog, and all three stay selected.

8. Drag **INK-0001** down about 1 cm and release it on its own place, then click **INK-0003** once.

   Expected: the drag opens nothing, and the one click opens INK-0003. Press Escape to close it, then Escape again until no card is selected.

9. Ctrl+click **INK-0001** and **INK-0003**, open the browser's device toolbar (F12, then Ctrl+Shift+M) at a width of 390 px, and scroll the board to Backlog. Press on INK-0001 and hold still for about a quarter of a second, then move. Holding for half a second or more opens the card's menu: press Escape and try again. Hold the card near the right edge until **In progress** fills the screen, about a second, and release there.

    Expected: a stack with a 2 is lifted, the board scrolls sideways while the page itself does not, and a toast reads "Moved 2 tickets to In progress".

Checked by script only, since no real pointer can do it while it holds a card: leaving the board with the browser's Back button during a drag, after which no card floats over the next page and the next click works.
