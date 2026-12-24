---
title: Keep Markdown table headers on one line and scroll a wide table sideways
type: feature
priority: Medium
reporter: lioneil
labels: [web, Quality of Life]
points: 3
created: 2026-11-06T16:41:40+08:00
updated: 2026-12-24T18:55:08+08:00
rank: 19076
sprint: SPRINT-0011
resolved: 2026-12-24T18:55:08+08:00
---

A table in rendered Markdown keeps each header cell on one line, and a table wider than its column scrolls sideways inside its own box while the page stays put. It applies wherever `document/Markdown.vue` renders text (ticket descriptions, comments, documents) and to tables in the description editor's Visual mode.

### Need / Pain / Gain

`.dk-md` sets `overflow-wrap: anywhere` (`web/src/components/document/Markdown.vue`, the `.dk-md` rule), so a table's cells break between any two letters to fit the column. A table with several columns squeezes into the width of the drawer or the reading margin, and a header such as "Acceptance" or "Priority" breaks mid-word over two or three lines. The table already has `display: block` and `overflow-x: auto` (the `.dk-md :deep(table)` rule), but its cells never grow wide enough to overflow, so it never scrolls. The description in `ticket/BodyEditor.vue` (`.dk-bodywrap :deep(.dk-md table)`) and the Visual editor's tables (Tiptap `TableKit`, `composables/useEditorKit.js`) have the same squeeze.

### Business Value

Tables in specs, analyses and tickets (the DEV-0094 analysis holds dozens) read as tables again: whole words in the headers, and wide tables reachable by scrolling instead of crushed into unreadable columns.

### User Story

As someone reading a ticket, comment or document with a table, I want its headers on one line and a wide table to scroll sideways, so that I can read every column without words broken mid-letter.

### Acceptance Criteria

1. [x] **Given** a Markdown table in a ticket description, a comment or a document, **then** every header cell (`th`) shows its text on one line.
2. [x] Body cells (`td`) wrap at word boundaries only; a single word longer than its cell, such as a long path or URL, may still break.
3. [x] **Given** a table wider than the column it is in, **then** the table scrolls sideways inside its own box, and the drawer, the reading margin and the page do not scroll sideways.
4. [x] **Given** a table narrower than its column, **then** it looks as it does today, with no scroll bar.
5. [x] The scrolling table can be reached and scrolled from the keyboard: it is focusable, shows the focus ring, and Left and Right scroll it.
6. [x] The description editor's Visual mode shows tables the same way: headers on one line, and a wide table scrolls sideways inside the editor.
7. [x] The mockup at `progress/mockup/` is approved before the change is built.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

A table that overflows is one Tab stop (`tabindex="0"`) in the reading order of the text around it, and Left and Right scroll it, as a browser scrolls any focused scroll box. A table that fits takes no Tab stop. Links inside a table keep their own Tab stops.

#### Accessibility

The scrolling box has `role="region"` and an accessible name, "Table, scrolls sideways" or the table's caption when it has one, so a screen reader announces why it is focusable. The focus ring uses the board's focus token in both themes. The table keeps its native table semantics; the wrapper adds none to its cells. No animation is involved.

#### Components and styling

The rule changes are in `document/Markdown.vue` (`.dk-md :deep(table)`, `th`, `td`, and an exception to `overflow-wrap: anywhere` inside tables) and in `ticket/BodyEditor.vue` for the description's table styles. The rendered HTML is inserted at runtime, so the focusable wrapper is added where `useMarkdown` post-processes the sanitized HTML, the same place that renders Mermaid diagrams. For the Visual editor, `TableKit` in `composables/useEditorKit.js` is configured with `table: { renderWrapper: true }`, so Tiptap wraps each table in a `.tableWrapper` box that takes the same overflow rules. No new component. The mockup shows a narrow table, a wide table at rest and scrolled, and the focus ring, in light and dark, at the drawer's width and at 390 px.

#### Responsive layout

At 1440 px a wide table scrolls inside the drawer's and the reading margin's columns. At 390 px every table that does not fit scrolls inside the 16 px gutters, and the page never scrolls sideways.

#### Read-only board

Unchanged: reading and scrolling a table needs no write access.

#### Empty, loading and error states

N/A: a table is either in the text or not. No toast is involved.

#### Live updates

Unchanged: a description, comment or document reloaded by a change from the CLI, an agent or another browser renders with the same rules, and the scroll position resets with the new render.

#### CLI, MCP and API parity

N/A: browser rendering only. The Markdown on disk does not change.

#### Bulk operations

N/A: rendering applies to each table on its own.

#### Documentation

None: no help text, README or wiki page describes table rendering.

### Out of Scope

- Sticky header rows or a sticky first column.
- Column resizing or sorting in rendered tables.
- Wrapping rules for text outside tables.

### Additional Information

- Related: DEV-0108 migrates the document components, `Markdown.vue` among them, to the style guide; whichever ships second carries the other's rules into its classes.
- Related: DEV-0049 (documents in the reading margin), where a wide table is narrowest.
- Since DEV-0118 the headers stay on one line and each rendered table has a scroll box. The `.dk-md` names in this ticket are now `.markdown` in `Markdown.vue` and `.body-editor-prose` in `BodyEditor.vue`. The spec lists what is left.
- Mockup approved 2026-12-24: long paths break at hyphens only.
- Added 2026-12-24 at the user's request: the description editor's toolbar stays on one row, and its tools scroll beside the Visual and Markdown switcher.
- Fixed with it: Tab went back to the top of the drawer after a wide code block, in `useFocusTrap.js`.
