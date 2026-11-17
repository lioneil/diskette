# Keep each row on the Planning page to one line, with at most three labels

Every row on the Planning page takes one line when the row is 560 px wide or more. A long title ends in an ellipsis, and the ticket's labels are right-aligned at the end of the title's cell, the first three as chips and the rest counted in a "+N" chip. A narrower row, on a phone or in a window from 761 px to about 900 px, takes its three short lines, each of them one line. The whole title and every label stay in the row's accessible name and in native tooltips, so nothing the ellipsis or the "+N" chip cuts is lost.

## Decisions

- **The chips are right-aligned at the end of the title cell.** The user approved the mockup's "At the cell's end" variant on 2026-11-17: the title takes the rest of the cell (`flex: 1 1 0`), so the chips line up from row to row. Rejected: the chips right after the title text, as DEV-0160 draws them, the mockup's "After the title" variant.
- **The title ends in an ellipsis as `TicketLine.vue` cuts its title.** `.planning-row-title` takes `overflow: hidden`, `text-overflow: ellipsis` and `white-space: nowrap` in place of `overflow-wrap: anywhere`, as `.ticket-line-title` in `web/src/components/ticket/TicketLine.vue` does, and `.planning-row-summary` stops wrapping. In the one-line layout the title gives way first, down to 40% of its cell (`min-width: 40%`); past that the label group shrinks (`flex: 0 1 auto`, `min-width: 0`, `overflow: hidden`) and the last label shown gives way first, so a very long label never draws over the column, priority, assignee or points cells.
- **Three labels, then "+N".** The row draws `LabelChip size="small"` for the first three labels in the ticket's order, then, when there are more, one `Chip` in the default color at `size="small"` reading "+N", N being the number of labels left out. A ticket with three labels or fewer shows them all and no "+N" chip. Rejected: two labels and "+N" so a row never draws more than three chips, which drops a label that fits.
- **Native tooltips show what is cut.** The title's `Block` has `title` set to the whole title, on every row, since a CSS ellipsis gives no event for when it cuts; the "+N" chip has `title` set to the hidden labels as the row already phrases them, "label docs" or "labels server and docs" (`listed` in `web/src/composables/useFormat.js`).
- **The accessible name is unchanged.** The `VisuallyHidden` phrase after the title keeps every label, the hidden ones included, and the chips' `Flex` stays `aria-hidden`, so a screen reader hears the whole title and every label. The tooltips add nothing to the name, since the title `Block` has text.
- **A narrow row takes three lines, each one line.** When the row is narrower than 560 px, whether on a phone or in a window from 761 px to about 900 px, it takes the layout the phone has today: the meta line, then the title, then the status and the chips. The user chose this on 2026-11-17 for the title cells of about 110 px to 290 px that the one-line layout left at those widths, and chose 560 px over 640 px so a 1280 px window with the Epics card (rows about 616 px wide) keeps one line, the 40% floor and the shortened last label covering its long chips. The switch is a container query on the row (`.planning-row` gets `container: planning-row / inline-size`), so the Epics card's side column counts; it replaces the 760 px media query for the row's layout, and the row sets its narrow grid columns in its own styles, as `EpicTicketRow.vue` sets its columns, so the `Grid`'s `phone-template` prop is dropped. The drag handle hides in the three-line layout, as on a phone today. Only the actions button's rest look stays on the 760 px media query: it shows at rest on a phone, where nothing hovers. Rejected: one line with the chips clipped, which cut chips mid-word at 800 px; one line with the chips hidden, which hides what the row is meant to show. In the three-line layout the title fills line 2 with the same ellipsis, and the chips stay on line 3 after the status, without wrapping. When the chips do not fit line 3, the last label shown gives way and ends in an ellipsis (`.planning-row-label-last`, `min-width: 0`), and the label group clips (`min-width: 0`, `overflow: hidden`) as a guard. The other chips and "+N" keep their width, since a chip's minimum width is its text. Rejected: every chip shrinking by its share, which the mockup showed cuts two chips at once ("style-gui…" and "compo…") for a 20 px overflow. Known limit: when the labels before the last are wider than the room by themselves, the clip can hide the "+N" chip and leave the last label as a sliver of its padding; the spoken name still reads every label.
- **`Chip.vue` can end its text in an ellipsis.** An ellipsis applies only to a block that holds the text, so `Chip` puts its slot in a `Block tag="span"` (`.chip-text`: `min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`), and its inner `Flex` (`.chip-content`) takes `min-width: 0`. A chip with room looks as today on the board's cards, in the drawer's label field and on the row.
- **No setting, no action.** The change is to how a row is drawn: no option, shortcut, context menu entry or bulk action, and the chips take no Tab stop or click of their own.
- **Mockup approved.** The mockup in this ticket's `progress/mockup/` was approved on 2026-11-17. It measured every desktop row at 40 px (today 40 px to 76 px), a phone row at 94 px with labels and 89 px without (today up to 154 px), and the "+N" text at 4.83:1 in light and 5.18:1 in dark. The default tint matches the row's hover fill, so on a hovered row the "+N" box blends into the row and its text shows, as the points badge does today; the user approved it so.
- **Size.** 3 points: filed at 2 and raised on 2026-11-17 when the narrow-row layout joined the ticket after review.

## User Stories

**US-1. As a writer planning a sprint**, _I want every row on the Planning page to take one line, with a long title cut by an ellipsis_, **so that** _a sprint and the backlog read as an even, dense list while I balance them_. Where: this ticket.

**US-2. As a planner looking over tickets with many labels**, _I want a row to show at most three labels and a count of the rest, lined up from row to row_, **so that** _a heavily labelled ticket still takes one line and the labels are easy to scan down the list_. Where: this ticket.

**US-3. As a pointer user**, _I want to read a cut title and the hidden labels by hovering them_, **so that** _I can check them without opening the drawer_. Where: this ticket.

**US-4. As a planner on a phone**, _I want each of a row's three lines to stay one line_, **so that** _the list stays as even on a phone as on a desktop_. Where: this ticket.

**US-5. As a screen reader user planning a sprint**, _I want to hear a row's whole title and every label_, **so that** _the ellipsis and the "+N" chip hide nothing from me_. Where: this ticket.

**US-6. As a planner whose teammates edit tickets from the CLI, an agent or another browser**, _I want the row's title, chips and "+N" count to follow those edits_, **so that** _the page stays current without a reload_. Where: this ticket; the row already re-renders from the reactive ticket (`web/src/components/planning/PlanningRow.vue`, the `ticket` prop).

## Acceptance Criteria

- AC-1: While the Planning row is 560 px wide or more, the Planning row shall draw its title on one line, ending in an ellipsis when the title does not fit its cell, so that the row is one line tall whatever its title and labels. (US-1)
- AC-2: While the Planning row is 560 px wide or more, the Planning row shall draw its chips right-aligned at the end of the title's cell on the title's line, without wrapping, and keep the column, priority, assignee and points cells in the same columns as rows with no labels. (US-2)
- AC-3: Where a ticket has more than three labels, the Planning row shall draw `LabelChip`s for its first three labels in the ticket's order, followed by one default-color small `Chip` reading "+N", where N is the number of the remaining labels. (US-2)
- AC-4: Where a ticket has between one and three labels, the Planning row shall draw a `LabelChip` for each label in order and no "+N" chip. (US-2)
- AC-5: The Planning row shall set the title's `title` attribute to the whole title, and the "+N" chip's `title` attribute to the hidden labels phrased as "label docs" for one and "labels server and docs" for more. (US-3)
- AC-6: While the Planning row is narrower than 560 px, whether on a phone or in a narrow window, the Planning row shall take three lines with each one line tall: the title ending in an ellipsis on line 2 and the chips after the column status on line 3 without wrapping, with no sideways scroll at 390 px. (US-4)
- AC-7: If, while the Planning row is narrower than 560 px, the chips do not fit line 3, then the Planning row shall shrink the last label chip shown and end its text in an ellipsis, while the other chips and the "+N" chip keep their full width. (US-4)
- AC-8: The Planning row button's accessible name shall read the whole title and the phrase naming every label of the ticket, the labels behind the "+N" chip included. (US-5)
- AC-9: Where a `Chip` has room for its text, the `Chip` shall draw as it does before this change on the board's cards, in the drawer's label field and on the Planning row. (US-2)
- AC-10: When a ticket's title or labels change from the CLI, an agent, the drawer or another browser, the Planning row shall show the new title, chips and "+N" count without a reload. (US-6)
- AC-11: If, while the Planning row is 560 px wide or more, its chips are wider than 60% of the title cell, then the Planning row shall keep 40% of the cell for the title, shrink the last label chip shown with an ellipsis and clip the chips at the cell's end, so that no chip draws over the column, priority, assignee or points cells. (US-1, US-2)

## Design

### The row: `web/src/components/planning/PlanningRow.vue`

The summary `Flex` (`.planning-row-summary`) drops `wrap`. The title `Block` gains `:title="ticket.title"`. The chips' `Flex` (`.planning-row-labels`) drops `wrap` and draws `LabelChip` for each of the first three labels, the last of them with the class `planning-row-label-last`, then a `Chip size="small"` reading `+{{ hiddenLabels.length }}` with `:title` set to the hidden labels' phrase when there are hidden labels. New computeds give the shown labels, the hidden labels and the hidden labels' phrase (`listed(hidden, 'label')`); `labelsLabel` keeps every label.

Styles: the title gets `flex: 1 1 0`, `min-width: 40%`, `overflow: hidden`, `text-overflow: ellipsis` and `white-space: nowrap` in place of `overflow-wrap: anywhere`, and keeps `grid-area: title`; the labels group gets `flex: 0 1 auto`, `min-width: 0` and `overflow: hidden`, and `.planning-row-label-last` gets `min-width: 0`, at every width. `.planning-row` gets `container: planning-row / inline-size`. The layout rules of today's `@media (max-width: 760px)` block (the narrow grid areas, `.planning-row-summary` as `display: contents`, the `labels` area and `.planning-row-grid-labelled`, the status's `min-width: 0`, the hidden handle) move to `@container planning-row (width < 560px)`, which also sets the narrow `grid-template-columns` (`auto auto minmax(0, 1fr) auto auto 26px`, the value the `Grid`'s `phone-template` prop gives today) and the title's `min-width: 0`. The actions button's rest look (`opacity: 1`, `margin-right: 2px`) stays in the 760 px media query.

The rows' data is unchanged, so no API, store or live-update code changes; the row re-renders from the same reactive ticket as today (AC-10).

### The chip: `web/src/components/containers/Chip.vue`

The inner `Flex` gets the class `chip-content` (`min-width: 0`), and the default slot moves into `<Block tag="span" class="chip-text">` (`min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`), before the close button. A chip with room keeps its size and look (AC-9), since its text keeps `white-space: nowrap` from `.chip`.

### Tests

`web/tests/PlanningRow.test.js` extends its label tests: four labels give chips `web`, `cli`, `docs` and `+1`; five labels give `+2` with the title "labels mcp and server"; three labels give no "+N" chip; the accessible name with five labels names all five; the last shown label has `planning-row-label-last` (the third with five labels, the second with two); one and two labels draw no "+N" chip; the title's `title` attribute is the whole title; a mounted row whose `reactive` ticket gains a fourth label shows "+1", and after two labels are removed marks the second as last. The layout criteria (AC-1, AC-2, AC-6, AC-7, AC-9, AC-11) are checked in a real browser at 1440 px, 800 px and 390 px, and at 1280 px with the Epics card, in both themes, since happy-dom lays nothing out.

### Feature checklist

The ticket's checklist holds as filed: no setting, shortcut, context menu entry or bulk action; the chips take no Tab stop; read-only viewers see the same row; no empty, loading or error state of its own; live updates come with the row's data; browser only; no documentation changes.

## Verification Plan

### VP-1: Labels, tooltips and spoken name (covers AC-3, AC-4, AC-5, AC-8)

- **Preconditions:** the `web/tests/PlanningRow.test.js` suite.
- **Expectations:** the row draws the first three labels and "+N", sets the tooltips, and names every label.
- **Verified when:** the tests for one, two, three, four and five labels and the reactive label change pass, with a five-label row's name reading `labels web, cli, docs, mcp, and server` and its "+2" chip's title `labels mcp and server`.

### VP-2: One-line layout (covers AC-1, AC-2, AC-5, AC-9, AC-11)

- **Preconditions:** a scratch project served with the branch's build, with a sprint holding tickets with long and short titles and no, one, three and five labels, one ticket whose first three labels are long (`documentation`, `accessibility`, `performance`, `web`), a browser at 1440 px, light and dark themes, and at 1280 px, where the Epics card shows beside the list.
- **Expectations:** every row is one line, long titles end in an ellipsis, the chips are right-aligned at the end of the title cell and line up from row to row, and hovering a cut title or a "+N" chip shows its tooltip; the board's cards and the drawer's label chips look as on `main`.
- **Verified when:** at 1440 px every Planning row's height is 40 px; at 1280 px with the Epics card every row is 40 px, keeps at least 40% of its title cell for the title, and has no chip past the left edge of its status cell; the screenshots match the approved mockup in both themes with a row hovered, a row focused and a row menu open, and the Board's cards and the drawer's label field match `main` side by side.

### VP-3: Three-line layout (covers AC-6, AC-7)

- **Preconditions:** the same project, with a ticket whose three shown labels are wider than line 3 (for example `web`, `style-guide`, `components`); a browser at 390 px and at 800 px.
- **Expectations:** at both widths each row has three one-line lines, the chips follow the column status, and the overflowing row cuts only its last label with an ellipsis.
- **Verified when:** at 390 px the overflowing row shows `web` and `style-guide` whole and the third chip ending in "…", no chip runs past the row's actions button, and `document.documentElement.scrollWidth` equals `clientWidth`; at 800 px every row is narrower than 560 px and shows its title on its own line, with no chip over another cell.

### VP-4: Live update (covers AC-10)

- **Preconditions:** the Planning page open on the scratch project.
- **Expectations:** a label added from the CLI changes the row's chips and "+N" count without a reload.
- **Verified when:** after `diskette edit <code> --label web --label cli --label docs --label mcp` on a ticket labelled `web`, `cli` and `docs` (`--label` replaces the set), its row shows `web`, `cli`, `docs` and "+1" within a few seconds with no reload.

## Amendments

- 2026-11-17, review: AC-1 and AC-2 changed from "While the window is wider than 760 px" to "While the Planning row is 560 px wide or more", and AC-6 and AC-7 changed from "While the window is 760 px wide or less" to "While the Planning row is narrower than 560 px". The final review measured title cells of about 110 px to 290 px between 761 px and about 900 px and at 1280 px with the Epics card, where the title shrank to nothing and the chips drew over the status; the user chose the three-line layout for a narrow row. The Decisions "A narrow row takes three lines" (in place of "Phone: three lines") and "Size" follow.
- 2026-11-17, review: AC-11 added, and the Decision "The title ends in an ellipsis" changed from "the label group does not shrink on desktop" to a 40% floor for the title with the label group shrinking past it, so very long labels never draw over the next cells in the one-line layout.
- 2026-11-17, review: the switch width set at 560 px of row width, after the user chose to keep a 1280 px window with the Epics card, whose rows are about 616 px wide, on one line.
