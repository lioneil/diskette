# Keep each row on the Planning page to one line, with at most three labels

**Goal:** every Planning row takes one line on desktop, its title cut with an ellipsis and its labels capped at three right-aligned chips and a "+N" chip; on a phone each of its three lines is one line.

**Architecture:** `PlanningRow.vue` stops the title cell from wrapping, cuts the title with an ellipsis, draws as many of the first three labels as fit whole and a "+N" `Chip` for the rest, adds native tooltips, and switches to three lines when the row is narrower than 560 px. A new composable, `useChipFit`, measures how many labels fit and refits when the row resizes. Tasks 1 and 2 are the build as first planned and after review; Task 3 replaces their squeezed last label with the whole-chip fit and puts `Chip.vue` back as it is on `main`.

**Tech stack:** Vue 3 single-file components, Vitest with happy-dom, the board's `containers/` and `ticket/` components.

## Global constraints

- Conventional Commits subject only, no trailer of any kind; no ticket code, task number or spec reference in source, tests or commit messages.
- No em dash or en dash anywhere, comments included.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px). Every `Flex` here keeps the gap it has today.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
- Classes are named after their component in whole words. The branch ends with no new class: Task 3 removes `chip-content`, `chip-text` and `planning-row-label-last`, which Tasks 1 and 2 added.
- Every visible change is one the approved mockup shows (this ticket's `progress/mockup/index.html`, "At the cell's end", approved 2026-11-17); any other visible difference is a regression to fix.
- Check in a real browser before hand-off: hover, focus, an open row menu, the dark theme and 390 px, on the Planning page, the Board's cards and the drawer's label field. happy-dom lays nothing out, so CSS with no effect passes the unit suite.
- Servers run in the foreground and are stopped before the agent finishes; none is left running.
- `cd web && npm run lint && npm run lint:rules && npm test && npm run build` pass.

## Code grounding

- Modify: `web/src/components/planning/PlanningRow.vue`: the title cell in the template (the `Flex` with class `planning-row-summary`, its title `Block` with class `planning-row-title`, and the `Flex` with class `planning-row-labels` holding the `LabelChip` loop), new computeds beside `labelsLabel`, and the scoped styles `.planning-row-summary`, `.planning-row-title` and the `@media (max-width: 760px)` block.
  - Props: none added or changed. The "+N" chip is `Chip` with its `makeColorProps` default `color` (`default`) and `size="small"`; `LabelChip` keeps `label` and `size="small"`.
  - Reuse: `LabelChip` (`web/src/components/ticket/LabelChip.vue`) for the shown labels, as the row draws them today; `Chip` (`web/src/components/containers/Chip.vue`) for "+N", the atom `LabelChip` wraps; `listed(items, noun)` in `web/src/composables/useFormat.js` for the "+N" tooltip, as `labelsLabel` already uses it; the ellipsis rules of `.ticket-line-title` in `web/src/components/ticket/TicketLine.vue` (`overflow: hidden`, `text-overflow: ellipsis`, `white-space: nowrap`). `TicketLine` itself does not fit: the row is a `Grid` with areas that change on a phone, and `TicketLine` is one `Flex` line.
  - Tier and composition: molecule, unchanged. The summary stays `Flex tag="span" align="center" gap="small"` without `wrap`; the labels stay `Flex tag="span" gap="x-small" aria-hidden="true"` without `wrap`; every element inside the row button stays a `span`, since a button holds phrasing content only (`Chip.vue` renders a `Sheet tag="span"`).
  - Classes: `planning-row-label-last` on the last shown `LabelChip` (reaches `Chip`'s root `Sheet` through attribute fallthrough, and the row's scoped style reaches a child component's root element), styled in the 760 px query. No class on the "+N" chip, since no rule styles it (`local/no-unstyled-class`). The row's styles never name `.chip`, which belongs to `Chip.vue`.
  - Events and docs: no emits. The component's doc comment says the title ends in an ellipsis and at most three labels show, then a count of the rest; each new computed gets a one-line comment, as `pointsLabel` and `labelsLabel` have.
  - Layout switch: the row's three-line layout follows the row's own width: `.planning-row` gets `container: planning-row / inline-size`, and the layout rules of the `@media (max-width: 760px)` block move to `@container planning-row (width < 560px)`, as `PlanningMainWindow.vue` switches its header with `@container main (width < 1260px)`. The `Grid`'s `phone-template` prop follows a 760 px media query in `Grid.vue` (`:where(.grid-phone-template)`), so the row sets its narrow `grid-template-columns` in the container block itself, as `EpicTicketRow.vue` sets its columns in its own styles, and the `phone-template` prop is removed from the row's `Grid`. The scoped `.planning-row-grid` rule outranks `Grid.vue`'s zero-specificity `:where(.grid-template)`. Only the actions button's rest look (`opacity: 1`, `margin-right: 2px`) stays in the 760 px media query.
  - Icons: none.
  - Shared defaults: none changed.
  - Tests: extends `web/tests/PlanningRow.test.js` (its `mount`, `accessibleName` and `ticket` helpers); core for which labels show, the "+N" count and the spoken name, peripheral for the layout.
  - Layers: web only. The server and `/api/v1` already send each ticket's `title` and `labels` (the row reads both today); the CLI (`diskette edit --title`, `--label`) and the MCP edit tool already change them; live updates reach the row through the same reactive `ticket` prop as its other fields.
- Modify: `web/src/components/containers/Chip.vue`: the template's inner `Flex` (gets class `chip-content`) and the default `<slot />` (moves into `<Block tag="span" class="chip-text">`), and two scoped rules.
  - Props: none changed.
  - Reuse: `Block` (`web/src/components/containers/Block.vue`) for the text span, as `TicketLine.vue` wraps its title in `Block tag="span" class="ticket-line-title"`.
  - Tier and composition: atom (`containers/`), unchanged. `Sheet tag="span"`, then `Flex tag="span" inline align="center" gap="none" class="chip-content"`, then `Block tag="span" class="chip-text"` and the optional close `Button`.
  - Classes: `chip-content` (`min-width: 0`) and `chip-text` (`min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`); both searched in `web/src`, unused.
  - Events and docs: the component's doc comment gains that the text ends in an ellipsis when the chip is squeezed.
  - Shared defaults: every `Chip` changes its DOM; its users are `LabelChip.vue` alone, drawn in `KanbanCard.vue` (template, the `LabelChip` loop at `size="small"`), `TicketMeta.vue` (the read-only labels loop and the closable loop with `@close="removeLabel(l)"`) and `PlanningRow.vue`. A chip with room keeps its size and look, checked in the browser on all three.
  - Tests: no `Chip` test file exists; the row tests read chip text through `textContent`, which the new span keeps. Peripheral: covered by the browser check and the User Testing Guide steps 7 and 11.
  - Layers: web only.
- Create: `web/src/composables/useChipFit.js`: how many of a row's labels fit whole in the chips' box, refitted when the row's width or the labels change.
  - Reuse: mirrors `useSlideGroup` in `web/src/composables/useSlideGroup.js` (a `ResizeObserver` created in a `watch` on the element ref, an overflow check from `scrollWidth` and `clientWidth`, `observer.disconnect()` in `onScopeDispose`, and nothing done where `ResizeObserver` is undefined) and the width-only check of `useAutoGrow` in `web/src/composables/useAutoGrow.js` (`if (el.clientWidth === width) return;`), so a height change never refits. No existing composable fits a count to a box.
  - Composable state: per call, since each row has its own box; no module-level state. The observer is released with `onScopeDispose`.
  - Events and docs: a JSDoc block with `@param` for each argument and `@returns` naming `shown` and `hidden`, as `useSlideGroup` has; `local/composable-shape` applies.
  - Tests: new `web/tests/useChipFit.test.js`, core (it decides what the planner sees), mirroring how `web/tests/useAutoGrow.test.js` stubs `ResizeObserver`.
  - Layers: web only.
- Test: `web/tests/PlanningRow.test.js`: which labels show and in what order, the "+N" count and tooltip, the title tooltip, the last-label class and the spoken name with hidden labels.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-11 | VP-2 | Tasks 1 and 2, User Testing Guide steps 1, 2, 12 and 16 |
| US-2 | AC-2, AC-3, AC-4, AC-11, AC-12, AC-13 | VP-1, VP-2 | Tasks 1, 2 and 3, `web/tests/PlanningRow.test.js`, `web/tests/useChipFit.test.js`, User Testing Guide steps 2 to 7, 12 and 13 |
| US-3 | AC-5 | VP-1, VP-2 | Task 1, `web/tests/PlanningRow.test.js`, User Testing Guide steps 3 and 4 |
| US-4 | AC-6, AC-7 | VP-3 | Tasks 1, 2 and 3, User Testing Guide steps 10 and 11 |
| US-5 | AC-8 | VP-1 | Task 1, `web/tests/PlanningRow.test.js`, User Testing Guide step 14 |
| US-6 | AC-10 | VP-4 | Tasks 1 and 2, `web/tests/PlanningRow.test.js` (the reactive test), User Testing Guide steps 15 and 16 |

## Phase 0: Mockup

The mockup at this ticket's `progress/mockup/index.html` (gitignored) was approved by the user on 2026-11-17 with the "At the cell's end" variant. The user approved the design, so it covers the component shapes; Task 1 starts without another sign-off.

## Phase 1: One-line rows

One slice: the row draws on one line with capped labels, and the chip can cut its text.

### Task 1: One-line rows in `PlanningRow.vue` and `Chip.vue`

**Kind:** core for which labels show, the "+N" count and the spoken name (what the planner and a screen reader user are told); peripheral for the layout and the chip's span
**Breaking cases:** four labels give three chips and "+1" while three labels give three chips and no "+N" (targets an off-by-one in the cap, such as `slice(0, 3)` against `length > 2`); five labels name all five in the row's accessible name (targets building the spoken phrase from the shown labels in place of every label)

**Files:**

- Modify: `web/src/components/planning/PlanningRow.vue`
- Modify: `web/src/components/containers/Chip.vue`
- Test: `web/tests/PlanningRow.test.js`

**Interfaces:**

- Consumes: `listed(items: string[] | undefined, noun: string) => string` from `useFormat()` in `web/src/composables/useFormat.js` ("label docs", "labels mcp and server", empty for none); `LabelChip` props `label: string` (required), `size: 'small' | 'default'`; `Chip` props `color` (default `'default'`), `size: 'small' | 'default'`, a default slot; the row's `ticket` prop, read for `title: string` and `labels?: string[]`.
- Produces: in `PlanningRow.vue`, `shownLabels: ComputedRef<string[]>` (the first three labels), `hiddenLabels: ComputedRef<string[]>` (the rest, empty for three or fewer) and `hiddenLabelsLabel: ComputedRef<string>` (`listed(hiddenLabels.value, 'label')`); `labelsLabel` keeps every label.

- [x] **Step 1: Write the failing tests.** In `web/tests/PlanningRow.test.js`, in the `PlanningRow labels` describe, with chip texts read as `[...root.querySelectorAll('.planning-row-labels > *')].map((c) => c.textContent.trim())`:
  - `draws three labels and no count for three labels`: `labels: ['web', 'cli', 'docs']` gives `['web', 'cli', 'docs']`.
  - `draws the first three labels and +1 for four`: `labels: ['web', 'cli', 'docs', 'mcp']` gives `['web', 'cli', 'docs', '+1']`, and the last chip's `title` is `label mcp`.
  - `draws the first three labels and +2 for five`: `labels: ['web', 'cli', 'docs', 'mcp', 'server']` gives `['web', 'cli', 'docs', '+2']`, and the last chip's `title` is `labels mcp and server`.
  - `marks the last shown label`: with five labels, `root.querySelector('.planning-row-label-last').textContent.trim()` is `docs`; with `labels: ['web', 'cli']` it is `cli`; there is one such element in each.
  - `gives the title its whole text as a tooltip`: `ticket({ type: 'bug', title: 'A long title that the row cuts' })` gives `root.querySelector('.planning-row-title').getAttribute('title')` equal to `A long title that the row cuts`.
  - In the `PlanningRow accessible name` describe, `names every label when some are hidden`: five labels give `Bug T-1 A title labels web, cli, docs, mcp, and server Todo high priority unassigned`.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/PlanningRow.test.js`: the four- and five-label tests fail on the chip texts (today every label draws and no "+N"), the last-label test fails on a `null` element, and the tooltip test fails on a `null` attribute. The three-label test and the five-label name test pass today and guard the change.
- [x] **Step 3: Implement.**
  - `Chip.vue`: give the inner `Flex` the class `chip-content` and wrap `<slot />` in `<Block tag="span" class="chip-text">`, importing `Block` from `@/components/containers/Block.vue`. Add `.chip-content { min-width: 0; }` and `.chip-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }`. Update the doc comment.
  - `PlanningRow.vue` script: import `Chip` from `@/components/containers/Chip.vue`; add the three computeds above, each with a one-line comment. Keep each computed a single expression, since `local/no-littering` keeps logic out of a component's script; if the cap of three needs a name, follow what that rule accepts.
  - `PlanningRow.vue` template: drop `wrap` from the summary `Flex` and the labels `Flex`; give the title `Block` `:title="ticket.title"`; loop `LabelChip` over `shownLabels` with `:class="{ 'planning-row-label-last': i === shownLabels.length - 1 }"`; after the loop, `<Chip v-if="hiddenLabels.length" size="small" :title="hiddenLabelsLabel">+{{ hiddenLabels.length }}</Chip>`. The `VisuallyHidden` phrase stays `labelsLabel`. Update the component's doc comment.
  - `PlanningRow.vue` styles, at every width: `.planning-row-title` keeps `grid-area: title` and `min-width: 0`, drops `overflow-wrap: anywhere`, and gains `flex: 1 1 auto`, `overflow: hidden`, `text-overflow: ellipsis` and `white-space: nowrap`; `.planning-row-labels` gains `flex: none`. Remove `row-gap: var(--space-1)` from `.planning-row-summary`: nothing in it wraps any more, so the rule is orphaned by this change.
  - `PlanningRow.vue` styles, inside `@media (max-width: 760px)`: `.planning-row-labels` gains `min-width: 0` and `overflow: hidden` beside its `grid-area: labels`; add `.planning-row-label-last { min-width: 0; }`. The grid templates, areas and `.planning-row-grid-labelled` stay as they are.
- [x] **Step 4: Run them, watch them pass.** `cd web && npx vitest run tests/PlanningRow.test.js`, then `npm run lint && npm run lint:rules && npm test && npm run build`.
- [x] **Step 5: Check in a browser.** Run the User Testing Guide's Setup steps 1 to 3 (build, the scratch project `/tmp/dk-0168`, `dk serve --port 7768` in the foreground), then drive Walkthrough steps 1 to 13 at 1440 px and 390 px, light and dark, with a row hovered, a row focused with the keyboard and a row menu open, and compare with the approved mockup. Measure every Planning row at 1440 px with `[...document.querySelectorAll('[data-planning-row]')].map((r) => r.getBoundingClientRect().height)` (each 40) and, at 390 px, `document.documentElement.scrollWidth === document.documentElement.clientWidth`. Compare the Board's cards and the drawer's label field with `main`. Stop the server before reporting.
- [x] **Step 6: Commit.** `feat(web): keep each Planning row to one line, with at most three labels and a count of the rest`

### Task 2: A narrow row takes three lines, and the review's test fixes

The final review measured title cells of about 110 px to 290 px in windows from 761 px to about 900 px and at 1280 px with the Epics card, where the title shrank to nothing and the chips drew over the status. The spec now sets the three-line layout below 560 px of row width and a 40% floor for the title in the one-line layout (AC-1, AC-2, AC-6, AC-7, AC-11).

**Kind:** peripheral for the layout (styling); core for the reactive label test (what the planner is told after a change)
**Breaking cases:** a row 559 px wide takes three lines and a row 560 px wide takes one (targets a threshold written as `<=` or keyed to the window); at 1280 px with the Epics card a ticket labelled `documentation`, `accessibility`, `performance` and `web` keeps 40% of its title cell for the title and draws no chip over its status (targets a label group that does not shrink)

**Files:**

- Modify: `web/src/components/planning/PlanningRow.vue`
- Test: `web/tests/PlanningRow.test.js`

**Interfaces:**

- Consumes: `shownLabels: ComputedRef<string[]>` (the first three labels), `hiddenLabels: ComputedRef<string[]>`, `hiddenLabelsLabel: ComputedRef<string>` in `PlanningRow.vue`; the `Grid` props `template` and `phoneTemplate` (`phoneTemplate` is removed from the row's `Grid`).
- Produces: no new names. `hiddenLabels` becomes `(props.ticket.labels ?? []).slice(shownLabels.value.length)`, so the cap of three is written once.

- [x] **Step 1: Tests.** In `web/tests/PlanningRow.test.js`: fold `draws one chip per label in order` into `draws three labels and no count for three labels` (one test, chip texts `['web', 'cli', 'docs']`); add `it.each` over `[['web'], ['web', 'cli']]` asserting the chip texts equal the labels and no chip reads `+N`; add `follows a label change on a mounted row`: mount with a `reactive` ticket labelled `web`, `cli`, `docs`, push `mcp`, await `nextTick`, expect chips `['web', 'cli', 'docs', '+1']` and the "+1" title `label mcp`; then set the labels to `['web', 'cli']`, await `nextTick`, expect chips `['web', 'cli']` and `.planning-row-label-last` reading `cli`. Show the reactive test can fail: break `hiddenLabels` (return `[]`), run it, quote the assertion, restore.
- [x] **Step 2: Implement.** In `PlanningRow.vue`: derive `hiddenLabels` from `shownLabels.value.length`; remove `phone-template` from the `Grid`. Styles at every width: `.planning-row` gains `container: planning-row / inline-size`; `.planning-row-title` takes `flex: 1 1 0` and `min-width: 40%` (keeping `overflow: hidden`, `text-overflow: ellipsis`, `white-space: nowrap`, `grid-area: title`); `.planning-row-labels` takes `flex: 0 1 auto`, `min-width: 0` and `overflow: hidden`; `.planning-row-label-last` takes `min-width: 0`. Move every layout rule of the `@media (max-width: 760px)` block into `@container planning-row (width < 560px)`: the narrow `grid-template-areas` for `.planning-row-grid` and `.planning-row-grid.planning-row-grid-handled`, `padding: 8px`, the `labelled` areas and the status's `min-width: 0`, `.planning-row-summary { display: contents; }`, `.planning-row-labels { grid-area: labels; }`, `.planning-row-handle { display: none; }`, plus `grid-template-columns: auto auto minmax(0, 1fr) auto auto 26px` on `.planning-row-grid` and `min-width: 0` on `.planning-row-title`. Keep `.planning-row-actions { opacity: 1; margin-right: 2px; }` in the 760 px media query. Update the comment above the block to say the row takes three short lines when it is narrower than 560 px.
- [x] **Step 3: Run.** `cd web && npx vitest run tests/PlanningRow.test.js`, then `npm run lint && npm run lint:rules && npm test && npm run build`.
- [x] **Step 4: Check in a browser.** Build with `make build` at the repo root and serve the scratch project in `/tmp/dk-0168` (the six tickets of Task 1's check plus `dk new "Write the release notes" --type task --priority Low --points 1 --label documentation --label accessibility --label performance --label web --column todo --sprint SPRINT-0001`) with `diskette serve --port 7768` in the foreground. Measure each row's width (`[data-planning-row]`), height and title width, and each chip group's right edge against its status cell's left edge, at windows of 1440, 1280 (the Epics card shows), 900, 800, 761 and 390 px; set the window so a row measures 559 px and 560 px and check the layout switches between them. Check a hovered row, a keyboard-focused row, an open row menu and a drag from the sprint to the Backlog at 800 px and 1440 px, since the container on the row could change where the menu or the drag ghost is placed. Stop the server before reporting.
- [x] **Step 5: Commit.** `fix(web): give a narrow Planning row three lines and keep room for a title beside long labels`

### Task 3: Show only whole chips, counting the rest in "+N"

The Task 2 build squeezed the last label to an empty sliver (`lint` on "Take every shared prop…") and cut long labels mid-word with "+N" hidden, at 1280 px with the Epics card. The user chose whole chips: the spec's AC-3, AC-4, AC-7 and AC-11 changed, AC-12 and AC-13 were added and AC-9 removed.

**Kind:** core for `useChipFit` (it decides which labels the planner sees); peripheral for the row's styles
**Breaking cases:** a box that fits two of three labels shows two and "+1", and after a resize wide enough for three shows three and no "+N" (targets a count that only ever drops); a box too narrow for any label shows "+N" alone with N the number of labels (targets a loop that stops at one)

**Files:**

- Create: `web/src/composables/useChipFit.js`
- Create: `web/tests/useChipFit.test.js`
- Modify: `web/src/components/planning/PlanningRow.vue`
- Modify: `web/src/components/containers/Chip.vue` (back to its `main` content)
- Modify: `web/tests/PlanningRow.test.js`

**Interfaces:**

- Consumes: `listed(items: string[] | undefined, noun: string) => string` from `useFormat()` in `web/src/composables/useFormat.js`; Vue's `ref`, `computed`, `watch`, `nextTick`, `toValue`, `onScopeDispose`; the row's `ticket` prop (`labels?: string[]`).
- Produces: `useChipFit(box, row, items, max) => { shown: ComputedRef<string[]>, hidden: ComputedRef<string[]> }`, where `box` and `row` are `Ref<HTMLElement | null | undefined>` (template refs, null until mounted), `items` is `MaybeRefOrGetter<string[] | undefined>` and `max` a number. `shown` is the first `count` items and `hidden` the rest.

The fit, since the order of measuring and rendering is the decision:

    count = min(max, items.length)          on mount, on a width change of row, on a change of items
    await nextTick()
    while count > 0 and box.scrollWidth > box.clientWidth:
        count -= 1
        await nextTick()

A refit that starts while one is running replaces it (a run number checked after each `await`). Width changes are read from `row.clientWidth` and compared with the last one seen, as `useAutoGrow` does, so the box resizing from a new count never starts another refit.

- [x] **Step 1: Write the failing tests.** In `web/tests/useChipFit.test.js`, call `useChipFit` inside an `effectScope` with a fake box whose `clientWidth` is a set number and whose `scrollWidth` is 50 px per shown item plus 4 px per gap between them (computed from `shown.value.length`), a fake row whose `clientWidth` the test sets, and a stubbed `ResizeObserver` the test can fire, as `web/tests/useAutoGrow.test.js` stubs it:
  - `shows every label that fits`: three items in a 160 px box give `shown` of all three and `hidden` empty.
  - `drops labels until the rest fit whole`: three items in a 120 px box give `shown` of the first two and `hidden` of the third.
  - `shows only the count when no label fits`: a 30 px box gives `shown` empty and `hidden` of all three.
  - `fits again when the row widens`: from a 120 px box to a 160 px box, firing the observer with a wider row, gives all three again.
  - `ignores a change of height`: firing the observer with the same row width leaves the count as it is.
  - `refits when the items change`: items going from three to four in a 160 px box give three shown and one hidden.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/useChipFit.test.js` against a stub `useChipFit` that returns every item as shown; quote the failing assertion of `drops labels until the rest fit whole`.
- [x] **Step 3: Implement.** Write `useChipFit.js` as the Interfaces and the fit above say, mirroring `useSlideGroup.js`. In `PlanningRow.vue`: replace `shownLabels` and `hiddenLabels` with `const { shown, hidden } = useChipFit(labelsBox, row, () => props.ticket.labels, 3)`, with template refs on the labels `Flex` (its element, `$el`, when the ref gives a component instance) and the row root; derive the "+N" tooltip from `hidden`; drop the `planning-row-label-last` class from the `LabelChip` loop and its style rule. Keep `.planning-row-labels` at `flex: 0 1 auto`, `min-width: 0`, `overflow: hidden` at every width, and the title's 40% floor. Put `Chip.vue` back to its content on `main` (`git show main:web/src/components/containers/Chip.vue`). In `PlanningRow.test.js`, remove the `marks the last shown label` test; the other label tests stand, since happy-dom measures every box as 0 wide, so `scrollWidth > clientWidth` never holds and all three labels show.
- [x] **Step 4: Run them, watch them pass.** `cd web && npx vitest run tests/useChipFit.test.js tests/PlanningRow.test.js`, then `npm run lint && npm run lint:rules && npm test && npm run build`.
- [x] **Step 5: Check in a browser.** Build with `make build` and serve the scratch project in `/tmp/dk-0168` (the seven tickets of the User Testing Guide's Setup step 2) with `diskette serve --port 7768` in the foreground. At 1440, 1280 (Epics card), 900, 800, 761 and 390 px: for every row, record the chips shown and the "+N" text, check every shown chip is whole (its right edge inside the labels box and its text not cut), no chip is past the left edge of the status cell, and the title keeps at least 40% of its cell in the one-line layout. Resize from 1280 to 1440 px and back with the page open and check the rows refit both ways and settle (log how many refits run per resize). Check a hovered row, a focused row, an open row menu and a drag at 1280 px. Check the Board's cards and the drawer's labels show every label in full, as on `main`. Stop the server before reporting.
- [x] **Step 6: Commit.** `feat(web): show only the Planning row labels that fit whole, counting the rest`

### Testing

- [x] **Unit** · `web/tests/useChipFit.test.js`: the six fit tests of Task 3. `web/tests/PlanningRow.test.js`: Task 1's tests less `marks the last shown label`, and Task 2's one- and two-label cases and the reactive label test.
- [x] **Feature** · N/A: the row's data and live updates are unchanged code; the browser check and the User Testing Guide cover the layout.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4. Run 2026-11-17 on commit 99b7d60: `npm run lint`, `npm run lint:rules`, `npm test` (155 files, 1487 tests) and `make build` exit 0; headless Chrome on the guide's seven tickets measured every row 40 px at 1440 px and at 1280 px with the Epics card (rows 642 px, title share 0.44 or more), three lines at 800 px and 390 px (rows 506 px and 340 px, chips after the status and before the actions button), every chip whole, no sideways scroll, a refit both ways between 1280 px and 1440 px, both tooltips, and `web cli docs +1` after the CLI edit with no reload.
  - AC-1: pass (VP-2)
  - AC-2: pass (VP-2)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-1)
  - AC-5: pass (VP-1, VP-2)
  - AC-6: pass (VP-3)
  - AC-7: pass (VP-3)
  - AC-8: pass (VP-1)
  - AC-10: pass (VP-4)
  - AC-11: pass (VP-2)
  - AC-12: pass (VP-1, VP-2)
  - AC-13: pass (VP-1, VP-2)

##### Manual *(covers VP-2, VP-3, VP-4)*

1. Build and serve: `cd /storage/development/lioneil/diskette && make build`, make the scratch project in `/tmp/dk-0168` with the seven tickets listed in the User Testing Guide's Setup step 2, and run `cd /tmp/dk-0168 && /storage/development/lioneil/diskette/diskette serve --port 7768` in the foreground.
2. Open http://127.0.0.1:7768/planning at 1440 px; expect every row 40 px tall and ABC-0002's chips `web`, `style-guide` and `components` right-aligned at the end of its title cell, after a title ending in "…".
3. Expect ABC-0004 to show `web`, `style-guide`, `lint` and "+1", and ABC-0005 `cli`, `mcp`, `server` and "+2".
4. Resize to 390 px; expect ABC-0002's line 3 to read Todo, `web`, `style-guide` and a third chip ending in "…", and no sideways scroll. Resize to 800 px; expect every row in the same three-line layout. Resize to 1280 px; expect the Epics card beside the lists, every row one line, and ABC-0007's chips stopping at its title cell's end with nothing over "Todo".
5. In a second terminal in `/tmp/dk-0168`, run `/storage/development/lioneil/diskette/diskette edit ABC-0006 --label web --label cli --label docs --label mcp`; expect ABC-0006 to show `web`, `cli`, `docs` and "+1" with no reload.
6. Cleanup: stop the server with Ctrl+C and run `rm -rf /tmp/dk-0168`.

## User Testing Guide

*Rehearsed 2026-11-17: driven twice end to end, the second time after the narrow-row and whole-chip changes; 4 steps corrected (7, 8, 9 and 10), and the last drive passed all 16 steps.*
*Needs you: nothing.*

### Setup

1. Build the binary with the web app from the branch, and define `dk` for it, in every terminal you use:

   ```bash
   cd /storage/development/lioneil/diskette && git checkout feature/DEV-0168-one-line-planning-rows && make build
   dk() { /storage/development/lioneil/diskette/diskette "$@"; }
   ```

2. Make a scratch project with an active sprint holding tickets with long and short titles and no, one, three and four labels, and a five-label ticket in the Backlog:

   ```bash
   rm -rf /tmp/dk-0168 && mkdir /tmp/dk-0168 && cd /tmp/dk-0168 && git init -q && git config user.email tester@example.com && git config user.name Tester && dk init --key ABC
   dk team add ari --name "Ari Lane" && dk whoami ari
   dk sprint new "Sprint one" && dk sprint start SPRINT-0001
   dk new "Roll serve to the next free port when its port is taken" --type feature --priority Medium --points 2 --assignee ari --label cli --column in-progress --sprint SPRINT-0001
   dk new "Move the drawer's document tabs into the ticket's own route so a reload keeps the open document" --type task --priority High --points 5 --label web --label style-guide --label components --column todo --sprint SPRINT-0001
   dk new "Keep the sort when the board reloads" --type bug --priority Low --points 1 --assignee ari --column review --sprint SPRINT-0001
   dk new "Take every shared prop from its props factory, and lint components for hand-written ones" --type feature --priority Medium --points 3 --assignee ari --label web --label style-guide --label lint --label components --column done --sprint SPRINT-0001
   dk new "Run diskette serve in the background and list or stop the boards it serves" --type feature --priority Medium --points 5 --label cli --label mcp --label server --label web --label docs --column backlog
   dk new "Filter the Planning page" --type feature --priority Medium --points 8 --label web --label cli --label docs --column todo --sprint SPRINT-0001
   dk new "Write the release notes" --type task --priority Low --points 1 --label documentation --label accessibility --label performance --label web --column todo --sprint SPRINT-0001
   git add -A && git commit -qm init
   ```

3. Start the board in the foreground: `cd /tmp/dk-0168 && dk serve --port 7768`, and open http://127.0.0.1:7768/planning in a 1440 px wide window. Keep a second terminal in `/tmp/dk-0168`, with `dk` defined, for the CLI steps.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. On the Planning page, find Sprint one's six rows and the Backlog's one row: expect every row to be one line, the same height as ABC-0003 "Keep the sort when the board reloads", which has no labels.
2. ABC-0002 "Move the drawer's document tabs…": expect the title to end in "…" and the `web`, `style-guide` and `components` chips right-aligned at the end of the title cell, their right edge lined up with ABC-0001's `cli` chip above, and the column, priority, assignee and points cells lined up with every other row.
3. ABC-0004 "Take every shared prop…": expect `web`, `style-guide`, `lint` and a gray "+1" chip. Hover "+1": expect the tooltip "label components".
4. Hover ABC-0002's title: expect the tooltip to show the whole title, "Move the drawer's document tabs into the ticket's own route so a reload keeps the open document".
5. In the Backlog, ABC-0005 "Run diskette serve…": expect `cli`, `mcp`, `server` and "+2"; hover "+2" and expect "labels web and docs".
6. Click the `style-guide` chip on ABC-0002: expect ABC-0002 to open in the drawer, as a click anywhere on the row does.
7. In the open drawer, look at the Labels field: expect `web`, `style-guide` and `components` with their full names, one per line. Click the Labels field: expect the Labels popover to show the same chips in full, each with its close button inside the chip, as before this change. Press Escape to close the popover, and Escape again to close the drawer. Open the Board (the sidebar's Board link): expect ABC-0002's and ABC-0004's cards to show every label in full, as before. Go back to the Planning page.
8. Press Tab until a Sprint one row is focused (about 28 presses from a fresh load), then Down to reach ABC-0004: expect the focus ring around the one-line row, the chips inside it, and no Tab stop on a chip. Open its row menu with Shift+F10: expect the menu as before; close it with Escape.
9. Switch to the dark theme (the gear in the top bar opens Settings, then Theme, Dark, then the X button at the top right of Settings) and hover ABC-0004: expect the chips and the "+1" text readable; the "+1" box blends into the hover fill, as the points badge does. Switch back to light.
10. Narrow the window to 390 px (or use the browser's device toolbar at 390 by 844): expect each row's three lines to be one line each, with every title too long for the width ending in "…" (short ones such as ABC-0003's fit whole); ABC-0002's third line to read Todo, `web`, `style-guide` and "+1" (hover "+1": "label components"); ABC-0004's to read Done, then its labels that fit whole and a "+N" for the rest; every chip whole, none cut; and no sideways scroll. Widen back to 1440 px.
11. Widen the window to 800 px: expect every row in the same three-line layout as at 390 px (the meta line, the title on its own line, then the column and the chips), and no chip drawn over another cell.
12. Widen the window to 1280 px: expect the Epics card on the right of the lists and every row one line again. ABC-0007 "Write the release notes": expect its title to keep at least 40% of the title cell, then only whole chips (such as `documentation` and "+3"), and nothing drawn over its "Todo" status. Expect no chip cut or squeezed on any row.
13. Widen the window from 1280 px to 1440 px: expect the rows that showed fewer chips at 1280 px, such as ABC-0002 and ABC-0007, to show more of their labels whole and a smaller "+N", without a reload.
14. With a screen reader, or the browser's accessibility inspector, check ABC-0004's row button name: expect "Feature ABC-0004 Take every shared prop from its props factory, and lint components for hand-written ones labels web, style-guide, lint, and components Done Medium priority assigned to Ari Lane 3 points".
15. In the second terminal run `dk edit ABC-0006 --label web --label cli --label docs --label mcp`: expect ABC-0006 "Filter the Planning page" to change from `web`, `cli`, `docs` to `web`, `cli`, `docs` and "+1" within a few seconds, with no reload.
16. Run `dk edit ABC-0003 --title "Keep the sort and the filters when the board reloads after a change from another browser or an agent"`: expect ABC-0003's row to show the new title within a few seconds, ending in "…", still one line.

### Cleanup

1. Stop the board with Ctrl+C in the first terminal.
2. Run `rm -rf /tmp/dk-0168` and `cd /storage/development/lioneil/diskette && git checkout main && make build`.
