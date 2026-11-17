# Keep each row on the Planning page to one line, with at most three labels

Every row on the Planning page takes one line at desktop width. A long title ends in an ellipsis, and the ticket's labels are right-aligned at the end of the title's cell, the first three as chips and the rest counted in a "+N" chip. On a phone a row keeps its three short lines, each of them one line. The whole title and every label stay in the row's accessible name and in native tooltips, so nothing the ellipsis or the "+N" chip cuts is lost.

## Decisions

- **The chips are right-aligned at the end of the title cell.** The user approved the mockup's "At the cell's end" variant on 2026-11-17: the title takes the rest of the cell (`flex: 1 1 auto`), so the chips line up from row to row. Rejected: the chips right after the title text, as DEV-0160 draws them, the mockup's "After the title" variant.
- **The title ends in an ellipsis as `TicketLine.vue` cuts its title.** `.planning-row-title` takes `overflow: hidden`, `text-overflow: ellipsis` and `white-space: nowrap` in place of `overflow-wrap: anywhere`, as `.ticket-line-title` in `web/src/components/ticket/TicketLine.vue` does, and `.planning-row-summary` stops wrapping. The title gives way first; the label group does not shrink on desktop.
- **Three labels, then "+N".** The row draws `LabelChip size="small"` for the first three labels in the ticket's order, then, when there are more, one `Chip` in the default color at `size="small"` reading "+N", N being the number of labels left out. A ticket with three labels or fewer shows them all and no "+N" chip. Rejected: two labels and "+N" so a row never draws more than three chips, which drops a label that fits.
- **Native tooltips show what is cut.** The title's `Block` has `title` set to the whole title, on every row, since a CSS ellipsis gives no event for when it cuts; the "+N" chip has `title` set to the hidden labels as the row already phrases them, "label docs" or "labels server and docs" (`listed` in `web/src/composables/useFormat.js`).
- **The accessible name is unchanged.** The `VisuallyHidden` phrase after the title keeps every label, the hidden ones included, and the chips' `Flex` stays `aria-hidden`, so a screen reader hears the whole title and every label. The tooltips add nothing to the name, since the title `Block` has text.
- **Phone: three lines, each one line.** At 760 px and below the title fills line 2 with the same ellipsis, and the chips stay on line 3 after the status, without wrapping. When the chips do not fit line 3, the last label shown gives way and ends in an ellipsis (`.planning-row-label-last`, `min-width: 0`), and the label group clips (`min-width: 0`, `overflow: hidden`) as a guard. The other chips and "+N" keep their width, since a chip's minimum width is its text. Rejected: every chip shrinking by its share, which the mockup showed cuts two chips at once ("style-gui…" and "compo…") for a 20 px overflow.
- **`Chip.vue` can end its text in an ellipsis.** An ellipsis applies only to a block that holds the text, so `Chip` puts its slot in a `Block tag="span"` (`.chip-text`: `min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`), and its inner `Flex` (`.chip-content`) takes `min-width: 0`. A chip with room looks as today on the board's cards, in the drawer's label field and on the row.
- **No setting, no action.** The change is to how a row is drawn: no option, shortcut, context menu entry or bulk action, and the chips take no Tab stop or click of their own.
- **Mockup approved.** The mockup in this ticket's `progress/mockup/` was approved on 2026-11-17. It measured every desktop row at 40 px (today 40 px to 76 px), a phone row at 94 px with labels and 89 px without (today up to 154 px), and the "+N" text at 4.83:1 in light and 5.18:1 in dark. The default tint matches the row's hover fill, so on a hovered row the "+N" box blends into the row and its text shows, as the points badge does today; the user approved it so.
- **Size.** 2 points, as filed.

## User Stories

**US-1. As a writer planning a sprint**, _I want every row on the Planning page to take one line, with a long title cut by an ellipsis_, **so that** _a sprint and the backlog read as an even, dense list while I balance them_. Where: this ticket.

**US-2. As a planner looking over tickets with many labels**, _I want a row to show at most three labels and a count of the rest, lined up from row to row_, **so that** _a heavily labelled ticket still takes one line and the labels are easy to scan down the list_. Where: this ticket.

**US-3. As a pointer user**, _I want to read a cut title and the hidden labels by hovering them_, **so that** _I can check them without opening the drawer_. Where: this ticket.

**US-4. As a planner on a phone**, _I want each of a row's three lines to stay one line_, **so that** _the list stays as even on a phone as on a desktop_. Where: this ticket.

**US-5. As a screen reader user planning a sprint**, _I want to hear a row's whole title and every label_, **so that** _the ellipsis and the "+N" chip hide nothing from me_. Where: this ticket.

**US-6. As a planner whose teammates edit tickets from the CLI, an agent or another browser**, _I want the row's title, chips and "+N" count to follow those edits_, **so that** _the page stays current without a reload_. Where: this ticket; the row already re-renders from the reactive ticket (`web/src/components/planning/PlanningRow.vue`, the `ticket` prop).

## Acceptance Criteria

- AC-1: While the window is wider than 760 px, the Planning row shall draw its title on one line, ending in an ellipsis when the title does not fit its cell, so that the row is one line tall whatever its title and labels. (US-1)
- AC-2: While the window is wider than 760 px, the Planning row shall draw its chips right-aligned at the end of the title's cell on the title's line, without wrapping, and keep the column, priority, assignee and points cells in the same columns as rows with no labels. (US-2)
- AC-3: Where a ticket has more than three labels, the Planning row shall draw `LabelChip`s for its first three labels in the ticket's order, followed by one default-color small `Chip` reading "+N", where N is the number of the remaining labels. (US-2)
- AC-4: Where a ticket has between one and three labels, the Planning row shall draw a `LabelChip` for each label in order and no "+N" chip. (US-2)
- AC-5: The Planning row shall set the title's `title` attribute to the whole title, and the "+N" chip's `title` attribute to the hidden labels phrased as "label docs" for one and "labels server and docs" for more. (US-3)
- AC-6: While the window is 760 px wide or less, the Planning row shall keep its three lines with each one line tall: the title ending in an ellipsis on line 2 and the chips after the column status on line 3 without wrapping, with no sideways scroll at 390 px. (US-4)
- AC-7: If, while the window is 760 px wide or less, the chips do not fit line 3, then the Planning row shall shrink the last label chip shown and end its text in an ellipsis, while the other chips and the "+N" chip keep their full width. (US-4)
- AC-8: The Planning row button's accessible name shall read the whole title and the phrase naming every label of the ticket, the labels behind the "+N" chip included. (US-5)
- AC-9: Where a `Chip` has room for its text, the `Chip` shall draw as it does before this change on the board's cards, in the drawer's label field and on the Planning row. (US-2)
- AC-10: When a ticket's title or labels change from the CLI, an agent, the drawer or another browser, the Planning row shall show the new title, chips and "+N" count without a reload. (US-6)

## Design

### The row: `web/src/components/planning/PlanningRow.vue`

The summary `Flex` (`.planning-row-summary`) drops `wrap`. The title `Block` gains `:title="ticket.title"`. The chips' `Flex` (`.planning-row-labels`) drops `wrap` and draws `LabelChip` for each of the first three labels, the last of them with the class `planning-row-label-last`, then a `Chip size="small"` reading `+{{ hiddenLabels.length }}` with `:title` set to the hidden labels' phrase when there are hidden labels. New computeds give the shown labels, the hidden labels and the hidden labels' phrase (`listed(hidden, 'label')`); `labelsLabel` keeps every label.

Styles: the title gets `flex: 1 1 auto`, `overflow: hidden`, `text-overflow: ellipsis` and `white-space: nowrap` in place of `overflow-wrap: anywhere`, and keeps `min-width: 0` and `grid-area: title`; the labels group gets `flex: none` on desktop. In the 760 px query the labels group gets `min-width: 0` and `overflow: hidden`, and `.planning-row-label-last` gets `min-width: 0`. The grid templates, areas and the `.planning-row-grid-labelled` modifier stay as they are.

The rows' data is unchanged, so no API, store or live-update code changes; the row re-renders from the same reactive ticket as today (AC-10).

### The chip: `web/src/components/containers/Chip.vue`

The inner `Flex` gets the class `chip-content` (`min-width: 0`), and the default slot moves into `<Block tag="span" class="chip-text">` (`min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`), before the close button. A chip with room keeps its size and look (AC-9), since its text keeps `white-space: nowrap` from `.chip`.

### Tests

`web/tests/PlanningRow.test.js` extends its label tests: four labels give chips `web`, `cli`, `docs` and `+1`; five labels give `+2` with the title "labels mcp and server"; three labels give no "+N" chip; the accessible name with five labels names all five; the last shown label has `planning-row-label-last` (the third with five labels, the second with two); the title's `title` attribute is the whole title. The layout criteria (AC-1, AC-2, AC-6, AC-7, AC-9) are checked in a real browser at 1440 px and 390 px in both themes, since happy-dom lays nothing out.

### Feature checklist

The ticket's checklist holds as filed: no setting, shortcut, context menu entry or bulk action; the chips take no Tab stop; read-only viewers see the same row; no empty, loading or error state of its own; live updates come with the row's data; browser only; no documentation changes.

## Verification Plan

### VP-1: Labels, tooltips and spoken name (covers AC-3, AC-4, AC-5, AC-8)

- **Preconditions:** the `web/tests/PlanningRow.test.js` suite.
- **Expectations:** the row draws the first three labels and "+N", sets the tooltips, and names every label.
- **Verified when:** the tests for one, two, three, four and five labels pass, with a five-label row's name reading `labels web, cli, docs, mcp, and server` and its "+2" chip's title `labels mcp and server`.

### VP-2: Desktop layout (covers AC-1, AC-2, AC-5, AC-9)

- **Preconditions:** a scratch project served with the branch's build, with a sprint holding tickets with long and short titles and no, one, three and five labels; a browser at 1440 px, light and dark themes.
- **Expectations:** every row is one line, long titles end in an ellipsis, the chips are right-aligned at the end of the title cell and line up from row to row, and hovering a cut title or a "+N" chip shows its tooltip; the board's cards and the drawer's label chips look as on `main`.
- **Verified when:** every Planning row's height is 40 px, the screenshots match the approved mockup in both themes with a row hovered, a row focused and a row menu open, and the Board's cards and the drawer's label field match `main` side by side.

### VP-3: Phone layout (covers AC-6, AC-7)

- **Preconditions:** the same project, with a ticket whose three shown labels are wider than line 3 (for example `web`, `style-guide`, `components`); a browser at 390 px.
- **Expectations:** each row has three one-line lines, the chips follow the column status, and the overflowing row cuts only its last label with an ellipsis.
- **Verified when:** the overflowing row shows `web` and `style-guide` whole and the third chip ending in "…", no chip runs past the row's actions button, and `document.documentElement.scrollWidth` equals `clientWidth`.

### VP-4: Live update (covers AC-10)

- **Preconditions:** the Planning page open on the scratch project.
- **Expectations:** a label added from the CLI changes the row's chips and "+N" count without a reload.
- **Verified when:** after `diskette edit <code> --label web --label cli --label docs --label mcp` on a ticket labelled `web`, `cli` and `docs` (`--label` replaces the set), its row shows `web`, `cli`, `docs` and "+1" within a few seconds with no reload.

## Amendments

None yet.
