# Keep Markdown table headers on one line and scroll a wide table sideways

**Goal:** Table cells keep whole words, and a table that does not fit scrolls in its own box, from the keyboard too, in rendered Markdown and in the Visual editor.

**Architecture:** CSS changes in `Markdown.vue` and `BodyEditor.vue`, Tiptap's own table wrapper in `useEditorKit.js`, and a `ResizeObserver` in `useMarkdown.js` that makes an overflowing box focusable.

**Tech stack:** Vue 3, Tiptap 3.35.2, scoped CSS.

## Global constraints

- Visible changes: whole words in body cells, the focus ring on a scrolling table, and in the Visual editor a scroll box and full-width tables. Any other visible difference is a regression.
- No new component, class of our own, token or lint suppression.

## Code grounding

- Modify: `web/src/composables/useMarkdown.js`: beside `wrapTables`, a function that sets or removes `tabindex`, `role` and `aria-label` on each `.markdown-table` box by comparing `scrollWidth` with `clientWidth`, run by a `ResizeObserver` on the box and its table.
  - Reuse: `useEpicsLayout.js` guards for a missing `ResizeObserver` and disconnects its observer; this mirrors it.
  - Composable state: one observer per host, disconnected before each `paint` and in the existing `onScopeDispose`.
  - Tests: none added, under Testing effort; `web/tests/useMarkdown.test.js` keeps passing.
- Modify: `web/src/components/document/Markdown.vue`: `overflow-wrap: break-word` on `th` and `td`, and the focus ring on `.markdown-table:focus-visible`.
  - Classes: `.markdown-table` exists; the ring uses `--focus-width`, `--accent` and `--focus-offset`, as `.body-editor-editable:focus-visible` does.
- Modify: `web/src/composables/useEditorKit.js`: `TableKit.configure({ table: { renderWrapper: true } })` in `extensions`.
  - Reuse: `renderHTML` in `@tiptap/extension-table` 3.35.2 then wraps the table in `div.tableWrapper`.
  - Tests: none added; `web/tests/useEditorKit.test.js` keeps passing, which covers the saved Markdown.
- Modify: `web/src/components/ticket/BodyEditor.vue`: `.tableWrapper` takes the bottom margin and `overflow-x: auto`, the table takes `width: 100%`, and cells take `overflow-wrap: break-word`.
  - Classes: `.tableWrapper` is Tiptap's name, reached through `:deep`, as `.selectedCell` is.
- Layers: web only. The server, API, CLI and MCP return the Markdown text unchanged.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-4 | VP-1 | Task 1, Walkthrough steps 2 to 4 |
| US-2 | AC-5 to AC-7 | VP-1 | Task 1, Walkthrough steps 5 to 7 |
| US-3 | AC-8 | VP-2 | Task 2, Walkthrough steps 8 to 10 |

## Phase 1: Tables that scroll

### Task 1: Rendered tables

**Kind:** peripheral
**Breaking cases:** a drawer resized until the table fits must lose the Tab stop (stale state); a repaint after a live update must observe the new tables (observer left on removed elements).
**Covered by:** User Testing Guide steps 2 to 7

- [ ] **Step 1:** Change `Markdown.vue` and `useMarkdown.js` as Code grounding says.
- [ ] **Step 2:** Commit: `feat(web): keep words whole in Markdown tables and scroll them by keyboard`.

### Task 2: Visual editor tables

**Kind:** peripheral
**Breaking cases:** a table as the last block must keep no bottom margin (the `:last-child` rule now matches the box); editing text beside a table must leave its Markdown unchanged (wrapper read back as content).
**Covered by:** User Testing Guide steps 8 to 10

- [ ] **Step 1:** Change `useEditorKit.js` and `BodyEditor.vue` as Code grounding says.
- [ ] **Step 2:** Commit: `feat(web): scroll wide tables inside the visual editor`.

### Testing

- [x] **Unit** · N/A: styling and focus attributes that depend on layout, which happy-dom does not compute.
- [x] **Feature** · N/A: no server change.
- [ ] **Verification** · Spec VP-1 and VP-2

##### Manual *(covers VP-1, VP-2)*

N/A: the User Testing Guide covers both.
