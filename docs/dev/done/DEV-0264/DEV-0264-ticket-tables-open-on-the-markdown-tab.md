---
title: Tables open on the Markdown tab
type: bug
priority: Medium
reporter: lioneil
labels: [web]
points: 2
created: 2026-12-23T16:40:33+08:00
updated: 2026-12-26T10:56:02+08:00
sprint: SPRINT-0011
rank: 19770
assignee: lioneil
resolved: 2026-12-26T10:56:02+08:00
---

### Description

A ticket whose description has a table always opens its editor on the Markdown tab, under the notice "Some formatting here can't be edited visually". This includes a table the editor wrote itself with neatly padded columns. The editor adds an extra blank line above each table when it writes Markdown, so the board finds a difference in text nobody changed. Found on 2026-12-23 while trying the board after the week's package updates.

### Steps to reproduce

1. On a board that can write, open any ticket and set its description to this text on the Markdown tab, then save:

   ```
   Text

   | Name | Count |
   | ---- | ----- |
   | a    | 1     |
   ```

2. Click the description to edit it again.

### Current result

The editor opens on the Markdown tab with the notice. Switching to the Visual tab, typing a word and saving writes the table with two blank lines above it:

```
Text


| Name | Count |
| ---- | ----- |
| a    | 1     |
```

`renderTableToMarkdown` in `@tiptap/extension-table` (`src/table/utilities/markdown.ts`) starts its output with a line break (`let out = '\n'`) and ends it with another. `fidelity` in `web/src/composables/useEditorKit.js` compares that output with the description and sets `isMarkdownNeeded`.

### Expected result

- A description whose tables have padded columns, as above, opens on the Visual tab, with no notice.
- Saving an edit made elsewhere in the description leaves the table and the blank lines around it as they were.
- A table with unpadded columns, such as `|---|---|`, still opens on the Markdown tab, because the editor would pad it. The test "opens a table it would pad on the Markdown tab" in `web/tests/useEditorKit.test.js` covers this and keeps passing.

### Additional information

- Feature: DEV-0016, the web board's editing.
- Environment: `main` at `d6b9a871`, `@tiptap/extension-table` 3.35.2, headless Chrome on Linux. The version before the 2026-12-23 update gives the same result.
- Severity: Everyone who edits a ticket with a table in the browser. The Markdown tab is the workaround, and no words are lost.
- Logs / screenshots: N/A
- Out of scope: callouts such as `> [!IMPORTANT]`, images, and code blocks inside numbered steps also open on the Markdown tab. The editor changes or drops their formatting, so the notice is right for them.
