# Add a Comment Sorter to the drawer

**Goal:** a button in the Comments header switches the threads between newest first and oldest first.

## Code grounding

- Create: `web/src/composables/useCommentOrder.js`: the shared order, its choices and its storage.
  - Reuse: mirrors `useTheme`: module state read once, and a setter that saves.
  - Storage: `commentOrder: 'diskette.comments.order'` in `PREFERENCES`; any value but `oldest` restores `newest`.
- Create: `web/src/components/ticket/CommentSorter.vue`: the button.
  - Reuse: `SortControl`, as `BoardToolbar.vue` uses it.
  - Tier: molecule, made of `Flex` and `SortControl`. The class `comment-sorter` was not in use.
- Move and modify: `web/src/components/board/SortControl.vue` to `web/src/components/controls/`: `persistentText` and `size`, each with a default that keeps the two present callers as they are, and attributes that reach the button. `BoardToolbar.vue`, `PlanningToolbar.vue` and `web/tests/SortControl.test.js` import it from there.
- Modify: `web/src/composables/useCommentThreads.js`: takes the order, newest first by default.
- Modify: `web/src/components/ticket/TicketComments.vue` and `ItemDetail.vue`: pass the order, and place the sorter in the header's `actions` slot once `useCommentThreads` counts two threads.
- Tests: none. The logic is one comparison, and no case of Testing effort applies.
- Layers: web only.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-7 | VP-1 | Task 1, Manual steps 1 to 7 |

## Phase 1: The sorter

### Task 1: The order and its button

**Kind:** peripheral (a view preference)
**Breaking cases:** a stored value that is no order (targets an unlabeled button); a comment that arrives under Oldest first (targets a list that ignores the order)

- [x] **Step 1: Add the order, the button and the thread order.** `Covered by: Manual steps 1 to 7.`

### Testing

- [x] **Unit** · N/A: see Tests under Code grounding.
- [x] **Feature** · N/A: the Manual runs the built board.
- [x] **Verification** · VP-1. Driven 2026-12-26 in headless Chrome on a scratch project: every step holds.

##### Manual *(covers VP-1)*

1. Open the ticket with three threads. Expect the newest first and the name "Sort comments: newest first".
2. Open the menu, press Down and Enter. Expect the oldest first, focus on the button, and `oldest` in storage.
3. Open the menu and press Escape. Expect the drawer to stay and focus on the button.
4. Press Up, then Down, on the closed button. Expect the order to follow and "Sort comments Newest first" and "Sort comments Oldest first" to be announced.
5. Reload, then add a comment from the CLI. Expect the oldest first, with the new comment last.
6. Open the tickets with one thread and with none. Expect no button.
7. Set the stored value to `garbage` and reload. Expect newest first. Repeat step 1 in each theme and at 390 px.

## User Testing Guide

*Rehearsed 2026-12-26: driven once in headless Chrome on a scratch project, 0 steps corrected and re-driven.*
*Needs you: nothing.*

### Walkthrough *(covers VP-1)*

1. Open a ticket with two or more comment threads. Expect "Newest first" at the right end of the Comments header.
2. Pick Oldest first. Expect the first comment on top.
3. Open another ticket with several threads. Expect the oldest first there too.
4. Focus the button and press Up. Expect newest first, with no menu.
5. Narrow the window to a phone's width. Expect the label to stay and the menu to open from the bottom.
