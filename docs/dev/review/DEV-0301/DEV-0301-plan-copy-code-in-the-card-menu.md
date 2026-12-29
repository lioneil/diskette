# Copy code in the card menu

**Goal:** a card's menu copies the ticket's code.

**Architecture:** one more item in `items` and one more branch in `pick` of `useTicketContextMenu.js`, through the `copy` function that the sprint menu uses.

## Code grounding

- Modify: `web/src/composables/useTicketContextMenu.js`: `items` lists `copy-code` first among the copies, and `pick` copies the code.
  - **Reuse:** `copy(text, said)` in `useClipboard.js`, called as `pick` in `useSprintMenu.js` calls it. The label and the toast are the same as there.
  - **Events and docs:** the JSDoc of the composable names the new item.
  - **Icons:** `IconCopy.vue` for Copy code, and `IconFileText.vue` for Copy file path. Both exist.
  - **Layers:** the web board only. The CLI and the MCP tools already print the code.
- Test: `web/tests/useTicketContextMenu.test.js`: its lists of the menu's items and its copy test include the new item. No test is added.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5 | VP-1 | Task 1, `web/tests/useTicketContextMenu.test.js` |

## Phase 1: the menu item

### Task 1: Copy code

**Kind:** peripheral

**Breaking cases:** the menu closes and returns the focus before the pick runs, so the copy must still reach the clipboard; a refused clipboard must show the code.

- [x] Add the item, the pick and the icon, and bring the existing test up to date.
- [x] Commit: `feat(web): copy a ticket's code from its card menu`

### Testing

- [x] **Unit** · `web/tests/useTicketContextMenu.test.js`: the item lists for a writer and a reader, and the pick.
- [x] **Feature** · N/A: no test is added.
- [x] **Verification** · VP-1, in Chrome at 1440 px and 390 px.

##### Manual

N/A: the User Testing Guide covers the whole change.

## User Testing Guide

*Rehearsed 2026-12-29: driven once, 0 steps corrected and re-driven. The wording of steps 2 and 3 was made clearer afterwards.*
*Needs you: starting the server in Setup step 2.*

### Setup

1. The test board is already made, in `/tmp/claude-1000/s/804230398688/scratchpad/copy-code/`, with the new build beside it.
2. Start it, and stop it with Ctrl+C when you are done:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/copy-code/guide/project
   XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/copy-code/guide/config ../../diskette serve --port 7798
   ```

### Walkthrough *(covers VP-1)*

1. Open http://127.0.0.1:7798/board and right-click the card INK-0001. Expect Copy code, Copy link and Copy file path together, in this order, with three different icons.
2. Press Copy code. Expect the toast "Copied INK-0001", and `INK-0001` when you paste into a text editor. Pasting into the board's filter would hide the other card.
3. Click the blank area below the lanes, press Tab until the card INK-0002 has the focus ring (about four times), and press Shift+F10. Move to Copy code with the down arrow and press Enter. Expect the toast "Copied INK-0002", and the focus ring back on the card.
4. Hold Ctrl and click both cards, then right-click one of them. Expect a menu titled "2 tickets" without the copy items.

### Cleanup

1. Stop the server with Ctrl+C.
