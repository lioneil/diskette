# Show a ticket's labels on its row on the Planning page

Each row on the Planning page shows its ticket's labels as the small tinted chips the board's cards draw. At desktop width the chips follow the title and wrap under it when they do not fit; on a phone they join the row's third line, after the column. A screen reader hears the labels as one phrase after the title. A ticket with no labels keeps today's row.

## Decisions

- **The chips are the card's.** `LabelChip` at `size="small"` in a wrapping `Flex` with the `x-small` gap, as `KanbanCard.vue` draws them in its template. No new component.
- **Desktop: the chips share the title's cell.** The title cell becomes a wrapping `Flex` (`.planning-row-summary`) holding the title text, then the chips' `Flex` (`.planning-row-labels`), with 8 px (`--space-2`) between the title and the chips and 4 px (`--space-1`) between a wrapped title and the chips' line, as the approved mockup draws it. A short title has its chips on its line; a long title pushes them onto a line under it, inside the same cell, so the column, priority, assignee and points cells keep their places. Rejected: a grid column of its own for the labels, which squeezes the chips into a narrow column beside a long title.
- **Phone: the chips join the column's line.** At 760 px and below, `.planning-row-summary` takes `display: contents`, so the title text fills line 2 and the chips' `Flex` takes a `labels` area on line 3 beside the status. Only a row with labels changes its areas: the grid gets `.planning-row-grid-labelled`, whose line 3 is `'status status labels labels labels labels'` and whose status drops its 92 px minimum, so it fits the glyph and code columns above it (78 px, the width of "In progress"). A row with no labels keeps today's areas, so a long column name never moves its code. A longer custom column name or a larger browser font widens the status on a labelled row and moves its code right; the mockup measured no shift for the five default columns. The DOM is the same at both widths.
- **One spoken phrase.** The chips are hidden from screen readers (`aria-hidden="true"` on their `Flex`), and a `VisuallyHidden` phrase right after the title reads "label web" for one label and "labels web and cli" or "labels web, cli, and docs" for more, joined with `Intl.ListFormat('en', { type: 'conjunction' })`. The row button's accessible name, which the row's content gives, gains it between the title and the column.
- **No setting, no action.** The chips are text inside the row button: no Tab stop, no click of their own. Filtering by a label stays with the Label filter menu, and editing labels stays with the drawer.
- **Mockup, then component shape.** A static mockup of a row with no label, one label and several labels, at 1440 px and 390 px, in both themes and on hover, and the pseudo-code shape of the changed `PlanningRow.vue`, are approved before the component is written. Both were approved on 2026-11-15; the mockup is in this ticket's `progress/mockup/` and the shape in `progress/shapes.md`. The mockup measured a labelled row with a wrapped title at 76 px on desktop (52 px today) and a labelled phone row 5 px taller than today's, and chip text at 4.95:1 or better on the hover background in both themes.
- **Size.** 2 points, as filed.

## User Stories

**US-1. As a writer planning a sprint**, _I want each ticket's labels on its row on the Planning page_, **so that** _I can tell the web, CLI and server work apart while I balance a sprint, without opening each ticket_. Where: this ticket.

**US-2. As a screen reader user planning a sprint**, _I want a row's labels read with its title_, **so that** _I hear the same mix of work a sighted planner sees_. Where: this ticket.

**US-3. As a planner narrowing the page with the Label filter**, _I want the matched label on each row_, **so that** _I can see why a row matched_. Where: this ticket; the Label filter exists in `web/src/composables/usePlanningView.js` (`menus`, key `label`).

## Acceptance Criteria

- AC-1: Where a ticket has labels, the Planning row shall draw one `LabelChip` at `size="small"` per label, in the ticket's label order, with the tint `labelColor` gives each name. (US-1, US-3)
- AC-2: While the window is wider than 760 px, the Planning row shall draw the chips after the title, on the title's line when they fit and on lines under the title, inside the title's cell, when they do not. (US-1)
- AC-3: While the window is wider than 760 px, the Planning row shall keep its column, priority, assignee and points cells in the same columns whether or not the ticket has labels. (US-1)
- AC-4: While the window is 760 px wide or less, the Planning row shall draw the chips on its third line after the column status, wrapping onto more lines when they do not fit, with no sideways scroll at 390 px. (US-1)
- AC-5: If a ticket has no labels, then the Planning row shall draw no chip and no extra line, keeping today's height at both widths. (US-1)
- AC-6: Where a ticket has labels, the Planning row button's accessible name shall read the phrase "label <name>" for one label, or "labels" followed by the names joined by `Intl.ListFormat('en', { type: 'conjunction' })`, right after the title. (US-2)
- AC-7: The Planning row's chips shall take no Tab stop and no click of their own: a click on a chip opens the ticket in the drawer, as a click anywhere on the row does. (US-1)
- AC-8: When a ticket's labels change from the CLI, an agent, the drawer or another browser, the Planning row shall show the new labels without a reload. (US-1, US-3)
- AC-9: The Planning row's chips shall be readable in the light and dark themes on the row's background and on its hover background. (US-1)

## Design

### The row: `web/src/components/planning/PlanningRow.vue`

The title's grid cell changes from a `Block` to a wrapping `Flex` holding the title `Block`, the spoken phrase and the chips. The grid's templates and areas stay as they are at desktop width; the phone media query gains the `labels` area on line 3 and the `display: contents` rule. A computed `labelsLabel` builds the phrase. The rows' data already carries `labels` from `/api/v1`: the Planning page's Label menu reads `t.labels` from the same tickets in `usePlanningView.js` (`menus`, key `label`), so no API, store or live-update code changes; the row re-renders from the same reactive ticket as its other fields do (AC-8).

Tests extend `web/tests/PlanningRow.test.js`: the accessible name with one, two and three labels and with none, and one chip per label in order. The layout criteria (AC-2 to AC-5, AC-9) are checked in a real browser at 1440 px and 390 px in both themes, since happy-dom lays nothing out.

### Feature checklist

The ticket's checklist holds as filed: no setting, shortcut, context menu entry or bulk action; the chips take no Tab stop; read-only viewers see the same chips; no empty, loading or error state of its own; live updates come with the row's data; browser only; no documentation changes.

## Verification Plan

### VP-1: Chips on the row (covers AC-1, AC-5, AC-7)

- **Preconditions:** a scratch project served with the branch's build, with a sprint holding a ticket with no label, one with `web`, and one with `web`, `cli` and `docs`.
- **Expectations:** the rows draw the chips in label order with the card's tints, the unlabelled row is unchanged, and clicking a chip opens the ticket.
- **Verified when:** each labelled row shows its chips in order with the same tints as the ticket's card on the Board, the unlabelled row's height matches a row on `main`, and a click on a chip opens that ticket in the drawer.

### VP-2: Desktop and phone layout (covers AC-2, AC-3, AC-4, AC-9)

- **Preconditions:** the same project; a browser at 1440 px and at 390 px, light and dark themes.
- **Expectations:** at 1440 px chips follow a short title and wrap under a long one while the right-hand cells stay aligned; at 390 px chips sit after the column on line 3; chips stay readable on hover.
- **Verified when:** the screenshots at both widths and both themes, with a row hovered, match the approved mockup, and the 390 px page has no sideways scroll (`document.documentElement.scrollWidth` equals `clientWidth`).

### VP-3: Spoken name (covers AC-6)

- **Preconditions:** the `PlanningRow.test.js` suite.
- **Expectations:** the row button's name reads the label phrase after the title.
- **Verified when:** the tests for one, two, three and no labels pass with names such as `Bug T-1 A title labels web and cli Todo high priority unassigned`.

### VP-4: Live update (covers AC-8)

- **Preconditions:** the Planning page open on the scratch project.
- **Expectations:** a label added from the CLI shows on the row without a reload.
- **Verified when:** after `diskette edit <code> --label web --label server` on a ticket labelled `web`, the row shows a `web` and a `server` chip within a few seconds with no reload.

## Amendments

- 2026-11-15, review: Decision "Desktop: the chips share the title's cell" changed from "the `small` gap" to 8 px across and 4 px between lines. The approved mockup draws a 4 px row gap, and the build's 8 px made a wrapped row 4 px taller than approved.
- 2026-11-15, planning: Decision "Phone: the chips join the column's line" changed from every row taking the new line-3 areas to only a row with labels taking them (`.planning-row-grid-labelled`). The mockup showed a row with no labels would otherwise move its code for a long column name.
