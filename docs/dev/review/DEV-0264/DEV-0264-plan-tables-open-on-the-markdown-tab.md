# Tables open on the Markdown tab

**Goal:** a description whose tables have padded columns opens on the Visual tab, and a save leaves the table and the blank lines around it as they were.

## Root cause

`renderTableToMarkdown` in `@tiptap/extension-table` starts and ends its output with a line break. The document writer already joins blocks with a blank line, so each table gains another blank line on both sides. `fidelity` in `web/src/composables/useEditorKit.js` compares that output with the description and finds a difference.

## Code grounding

- Modify: `web/src/composables/useEditorKit.js`: `TrimmedTable` extends Tiptap's `Table` and trims what `renderTableToMarkdown` returns, as `HintItalic` in the same file extends Tiptap's `Italic`. `extensions` uses it in place of the kit's table.
  - Tests: none. The bug has been met once. The test "opens a table it would pad on the Markdown tab" keeps passing.
  - Layers: web only.

## Fix

- [x] **Trim the table's line breaks, except anywhere inside a list.** A list item joins its blocks with one line break. A table straight under a line of text is read back as text, and a table in a quote joins the quote after it. There the output stays as it was, so a table inside a list still opens on the Markdown tab.

## Verification

- [x] A padded table first, last, between paragraphs, under a heading, beside another table, and in a quote opens on the Visual tab. Each did not before the fix.
- [x] The document read back from what the editor writes has the same content in every case, including a table in a numbered, bulleted or task list. A quoted table in a list item keeps its rows when another quote follows it.
- [x] A table with aligned columns opens on the Visual tab only when its separator row is written as the editor writes it, with the colon added to the dashes. The usual form still opens on the Markdown tab, as before.
- [x] In headless Chrome on a scratch project: the ticket's text opens on the Visual tab with no notice, and typing one word and saving changes only that line of the file.
- [x] `web/tests/useEditorKit.test.js`: 35 passed.

## User Testing Guide

*Rehearsed 2026-12-26: driven once in headless Chrome on a scratch project, 0 steps corrected and re-driven.*
*Needs you: nothing.*

### Walkthrough

1. On a board that can write, open a ticket, set its description to this text on the Markdown tab and save:

   ```
   Text

   | Name | Count |
   | ---- | ----- |
   | a    | 1     |
   ```

2. Click the description. Expect the Visual tab, with no notice.
3. Type a word in the first line and save. Expect the Markdown tab to show the table as you wrote it, with one blank line above it.
4. Change the separator row to `|---|---|` and save, then click the description. Expect the Markdown tab with the notice.
