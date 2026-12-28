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
| US-1 | AC-1, AC-4, AC-7, AC-11, AC-13 to AC-15 | VP-1, VP-2, VP-4 | Task 1, guide steps 2, 3, 5 |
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

- [ ] **Step 1:** Add `useBoardDrag`, `moveToPlace` with its test, and the `lead` argument.
- [ ] **Step 2:** Change `useLaneSortable`, `useCardSelect` and `KanbanCard`.
- [ ] **Step 3:** Drive it in Chrome and commit.

### Testing

- [ ] **Unit** · `web/tests/useBoardBatchMoves.test.js`: the order written among hidden cards.
- [x] **Feature** · N/A: the server is unchanged, and the drag is driven in a real browser.
- [ ] **Verification** · Spec VP-1 to VP-4.

##### Manual *(covers VP-1 to VP-4)*

The User Testing Guide's steps, and a script for the themes, the contrast, touch and the viewer.

## User Testing Guide

Written with the real project after the build, before the hand-off. It covers VP-1 to VP-4: the drag from two lanes, an unselected card, a drop in a sorted lane, a drop where the card was lifted, and a refused epic.
