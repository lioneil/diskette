# Keep Markdown table headers on one line and scroll a wide table sideways

**Goal:** Table cells keep whole words, and a table that does not fit scrolls in its own box, from the keyboard too, in rendered Markdown and in the Visual editor.

**Architecture:** CSS changes in `Markdown.vue` and `BodyEditor.vue`, a `ResizeObserver` in `useMarkdownTables.js` that makes an overflowing box focusable, and the existing `SlideGroup` for the toolbar.

**Tech stack:** Vue 3, Tiptap 3.35.2, scoped CSS.

## Global constraints

- Visible changes: whole words in body cells, the focus ring on a scrolling table, in the Visual editor a scroll box and full-width tables, and the one-row toolbar. Any other visible difference is a regression.
- No new component, class of our own, token or lint suppression.

## Code grounding

- Create: `web/src/composables/useMarkdownTables.js`: makes the box of a table that overflows a named Tab stop, by comparing `scrollWidth` with `clientWidth`.
  - Reuse: `useEpicsLayout.js` guards for a missing `ResizeObserver` and disconnects its observer; this mirrors it.
  - Composable state: one observer per host, disconnected before each `observe` and in `onScopeDispose`.
  - Tests: none added, under Testing effort; `web/tests/useMarkdown.test.js` keeps passing.
- Modify: `web/src/composables/useMarkdown.js`: `paint` calls `observe` after it inserts the HTML.
- Modify: `web/src/components/document/Markdown.vue`: `overflow-wrap: break-word` on `th` and `td`. The focus ring is the global `:focus-visible` rule in `imago-components.css`.
- Modify: `web/src/composables/useEditorKit.js`: `TableKit` takes a `View` that sets `tabindex="-1"` on the box Tiptap's own `TableView` makes.
  - Tests: none added; `web/tests/useEditorKit.test.js` keeps passing, which covers the saved Markdown.
- Modify: `web/src/components/ticket/BodyEditor.vue`: the table's box scrolls, the table fills the width, cells keep whole words, and the tools are in a `SlideGroup` beside the switcher.
  - Reuse: `SlideGroup.vue`, as `TicketBreadcrumbs.vue` uses it.
  - Classes: the box is reached as `div:has(> table)`, because `.tableWrapper` is Tiptap's name and `local/class-name-prefix` would need an exception for it.
- Modify: `web/src/composables/useBodyEditor.js`: `showTool` scrolls a focused tool into view.
- Modify: `web/src/components/containers/SlideGroup.vue`: the scroller takes `tabindex="-1"`, its padding leaves room for the focus ring, and its fades reach the scroller's edge.
  - Shared defaults: `TicketBreadcrumbs.vue` is the other caller; its row keeps its size.
- Modify: `web/src/composables/useFocusTrap.js`: a Tab stop the browser makes inside the container counts as inside.
  - Shared defaults: the ticket drawer, `Modal`, the Epics sheet and the sprint sheet use it.
- Layers: web only. The server, API, CLI and MCP return the Markdown text unchanged.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-4 | VP-1 | Task 1, Walkthrough steps 2 and 3 |
| US-2 | AC-5 to AC-7 | VP-1 | Task 1, Walkthrough steps 4 to 6 |
| US-3 | AC-8, AC-11 | VP-2 | Task 2, Walkthrough steps 7, 8 and 11 |
| US-4 | AC-9, AC-10 | VP-2 | Task 3, Walkthrough steps 9 and 10 |

## Phase 1: Tables that scroll

### Task 1: Rendered tables

**Kind:** peripheral
**Breaking cases:** a drawer resized until the table fits must lose the Tab stop (stale state); a repaint after a live update must observe the new tables (observer left on removed elements).
**Covered by:** User Testing Guide steps 2 to 6

- [x] **Step 1:** Change `Markdown.vue`, `useMarkdown.js` and `useMarkdownTables.js` as Code grounding says.
- [x] **Step 2:** Commit: `feat(web): keep words whole in Markdown tables and scroll them by keyboard`.

### Task 2: Visual editor tables

**Kind:** peripheral
**Breaking cases:** a table as the last block must keep no bottom margin (the `:last-child` rule now matches the box); editing text beside a table must leave its Markdown unchanged (wrapper read back as content).
**Covered by:** User Testing Guide steps 7, 8 and 11

- [x] **Step 1:** Change `useEditorKit.js` and `BodyEditor.vue` as Code grounding says.
- [x] **Step 2:** Commit: `feat(web): scroll wide tables inside the visual editor`.

### Task 3: One-row toolbar

**Kind:** peripheral
**Breaking cases:** a tool partly past the edge takes the focus (the browser does not scroll for it); the Markdown tab, where no tool can run (the scroller itself becomes a Tab stop).
**Covered by:** User Testing Guide steps 9 to 11

- [x] **Step 1:** Change `BodyEditor.vue`, `useBodyEditor.js`, `SlideGroup.vue` and `useFocusTrap.js` as Code grounding says.
- [x] **Step 2:** Commit: `feat(web): keep the description toolbar on one row`.

### Testing

- [x] **Unit** · N/A: styling and focus attributes that depend on layout, which happy-dom does not compute.
- [x] **Feature** · N/A: no server change.
- [x] **Verification** · Spec VP-1 and VP-2

##### Manual *(covers VP-1, VP-2)*

N/A: the User Testing Guide covers both.

## User Testing Guide

*Rehearsed 2026-12-24: driven once, 3 steps corrected and re-driven.*
*Needs you: starting the server (Walkthrough step 1).*

### Setup

Already run. `/tmp/tables-demo` holds a board with two tickets, and `diskette` in the repo is built from the branch.

### Walkthrough *(covers VP-1, VP-2)*

1. Start the board, and leave it running:

   ```
   cd /tmp/tables-demo
   XDG_CONFIG_HOME=/tmp/tables-demo/.config /storage/development/lioneil/diskette/diskette serve --port 7795
   ```

2. Open http://127.0.0.1:7795/board/TB-0001. Expect the first table to show whole words, with its last columns cut off at the right and a scroll bar under it.
3. Look at the second table, Key and Action. Expect it to fill the width with no scroll bar.
4. Press Tab until the first table has the focus ring, then press Right several times. Expect the table to scroll and the drawer to stay still.
5. Press Tab once more. Expect the focus to skip the Key and Action table and go to the Links heading.
6. Drag the drawer's left edge until the first table fits. Expect its scroll bar to go away.
7. Make the drawer narrow again and click the text "Text between the tables." Expect the editor to open with the wide table inside its frame.
8. Type a word in that line and press Save. Expect the word in the text and both tables unchanged.
9. Click the same text again to open the editor. Expect the toolbar on one row, with the last tools faded beside the Visual and Markdown switcher.
10. Press Shift+Tab until a tool has the focus ring, then press Right until Divider. Expect each tool to scroll fully into view. Undo and Redo are off until something is typed, so the arrows skip them.
11. Click the Markdown switcher. Expect the focus on the source. Press Tab twice, and expect the focus on Cancel, then Save. Press Cancel.
12. Open http://127.0.0.1:7795/board/TB-0002. Press Tab until the wide code block has the focus ring, then once more. Expect the focus on the link under it.
13. Press F12, then Ctrl+Shift+M, set the width to 390, and open http://127.0.0.1:7795/board/TB-0001. Expect the table to scroll in its box and the page not to scroll sideways.

### Cleanup

1. Stop the server with Ctrl+C, then remove the scratch project:

   ```
   rm -r /tmp/tables-demo
   ```
