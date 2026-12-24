# Keep Markdown table headers on one line and scroll a wide table sideways

A Markdown table keeps whole words in its cells and, when it does not fit, scrolls sideways in its own box from the mouse or the keyboard. The description editor's Visual mode shows tables the same way. The user approved the mockup at `progress/mockup/index.html` on 2026-12-24 and chose that long paths break at hyphens only.

## Decisions

- **Headers and the scroll box already exist.** `Markdown.vue` gives `th` `white-space: nowrap`, and `wrapTables` in `web/src/composables/useMarkdown.js` puts each table in a `.markdown-table` box with `overflow-x: auto`. This ticket adds the word breaking, the keyboard access and the editor's box.
- **Cells take `overflow-wrap: break-word`.** The inherited `anywhere` lets a column shrink to one letter, so words split before the table overflows. `break-word` keeps the longest word as the column's least width.
- **A long path makes the table scroll.** It breaks where the browser breaks text, such as after a hyphen. A 240 px limit on code and links was rejected: it split names at any letter and turned inline code into a block.
- **Only a table that overflows is focusable.** A `ResizeObserver` checks each box and its table, since the drawer can be resized and an image can load late.
- **The editor's box takes no Tab stop.** Tab and the arrow keys belong to the text there, and the browser scrolls the box to follow the caret.
- **An editor table fills the width.** The rendered description already gives tables `width: 100%`, so the table keeps its width when the editor opens.

## User Stories

**US-1. As someone reading a ticket, comment or document**, _I want whole words and a table that scrolls_, **so that** _I can read every column_. Where: this ticket.

**US-2. As someone who reads with the keyboard**, _I want to reach and scroll a wide table_, **so that** _I can read the columns past its edge_. Where: this ticket.

**US-3. As someone editing a description**, _I want tables to look as they do when read_, **so that** _a wide one stays inside the editor_. Where: this ticket.

## Acceptance Criteria

- AC-1: The board shall show the text of every `th` of a rendered table on one line. (US-1)
- AC-2: The board shall break the text of a `td` only where the browser allows a line break, such as a space or a hyphen. (US-1)
- AC-3: While a table is wider than its column, its box shall scroll sideways, and the drawer and the page shall not. (US-1)
- AC-4: While a table fits its column, it shall look as it did before, with no scroll bar and no Tab stop. (US-1)
- AC-5: While a rendered table overflows, its box shall have `tabindex="0"`, `role="region"` and the accessible name `Table, scrolls sideways`, or the text of the table's caption when it has one. (US-2)
- AC-6: While the box has the keyboard focus, it shall show the board's focus ring, and Left and Right shall scroll it. (US-2)
- AC-7: When a resize makes a table start or stop overflowing, its box shall gain or lose the attributes of AC-5. (US-2)
- AC-8: The Visual editor shall apply AC-1 to AC-3 to its tables, fill the width with a table that fits, and save the same Markdown as before. (US-3)

## Verification Plan

### VP-1: Read tables (covers AC-1 to AC-7)

- **Preconditions:** a scratch board whose ticket has a wide and a narrow table in its description, a comment and a document.
- **Expectations:** the criteria hold at 1440 px and 390 px, in light and dark.
- **Verified when:** each is seen in a real browser, with the scroll position read after real Tab and arrow key presses.

### VP-2: Edit tables (covers AC-8)

- **Preconditions:** the same ticket, opened in the Visual editor.
- **Expectations:** the wide table scrolls inside the frame, and saving an edit outside the table leaves the table's Markdown as it was.
- **Verified when:** both are seen in a real browser and in the ticket's file.
