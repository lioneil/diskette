# Keep each row on the Planning page to one line, with at most three labels

**Goal:** every Planning row takes one line on desktop, its title cut with an ellipsis and its labels capped at three right-aligned chips and a "+N" chip; on a phone each of its three lines is one line.

**Architecture:** Two components change. `PlanningRow.vue` stops the title cell from wrapping, cuts the title with an ellipsis, draws the first three labels and a "+N" `Chip`, and adds native tooltips. `Chip.vue` puts its text in a span that can end in an ellipsis, so the last label on a phone row can give way when line 3 is full.

**Tech stack:** Vue 3 single-file components, Vitest with happy-dom, the board's `containers/` and `ticket/` components.

## Global constraints

- Conventional Commits subject only, no trailer of any kind; no ticket code, task number or spec reference in source, tests or commit messages.
- No em dash or en dash anywhere, comments included.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px). Every `Flex` here keeps the gap it has today.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
- Classes are named after their component in whole words. The new ones are `chip-content` and `chip-text` (in `Chip.vue`) and `planning-row-label-last` (in `PlanningRow.vue`); `grep -rn "chip-content\|chip-text\|planning-row-label-last" web/src` matches only `field-chip-content*` in `FieldChipContent.vue`, a different whole name, so `local/no-shared-class` passes.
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
- Test: `web/tests/PlanningRow.test.js`: which labels show and in what order, the "+N" count and tooltip, the title tooltip, the last-label class and the spoken name with hidden labels.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 | VP-2 | Task 1, User Testing Guide steps 1, 2 and 13 |
| US-2 | AC-2, AC-3, AC-4, AC-9 | VP-1, VP-2 | Task 1, `web/tests/PlanningRow.test.js`, User Testing Guide steps 2 to 7 |
| US-3 | AC-5 | VP-1, VP-2 | Task 1, `web/tests/PlanningRow.test.js`, User Testing Guide steps 3 and 4 |
| US-4 | AC-6, AC-7 | VP-3 | Task 1, User Testing Guide step 10 |
| US-5 | AC-8 | VP-1 | Task 1, `web/tests/PlanningRow.test.js`, User Testing Guide step 11 |
| US-6 | AC-10 | VP-4 | Task 1, User Testing Guide steps 12 and 13 |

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

### Testing

- [x] **Unit** · `web/tests/PlanningRow.test.js`: the six tests above, and the existing name and label tests unchanged (the three-label chip test now reads through `.planning-row-labels > *`).
- [ ] **Feature** · N/A: the row's data and live updates are unchanged code; the browser check and the User Testing Guide cover the layout.
- [ ] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4.

##### Manual *(covers VP-2, VP-3, VP-4)*

1. Build and serve: `cd /storage/development/lioneil/diskette && make build`, make the scratch project in `/tmp/dk-0168` with the six tickets listed in the User Testing Guide's Setup step 2, and run `cd /tmp/dk-0168 && /storage/development/lioneil/diskette/diskette serve --port 7768` in the foreground.
2. Open http://127.0.0.1:7768/planning at 1440 px; expect every row 40 px tall and ABC-0002's chips `web`, `style-guide` and `components` right-aligned at the end of its title cell, after a title ending in "…".
3. Expect ABC-0004 to show `web`, `style-guide`, `lint` and "+1", and ABC-0005 `cli`, `mcp`, `server` and "+2".
4. Resize to 390 px; expect ABC-0002's line 3 to read Todo, `web`, `style-guide` and a third chip ending in "…", and no sideways scroll.
5. In a second terminal in `/tmp/dk-0168`, run `/storage/development/lioneil/diskette/diskette edit ABC-0006 --label web --label cli --label docs --label mcp`; expect ABC-0006 to show `web`, `cli`, `docs` and "+1" with no reload.
6. Cleanup: stop the server with Ctrl+C and run `rm -rf /tmp/dk-0168`.

## User Testing Guide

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
   git add -A && git commit -qm init
   ```

3. Start the board in the foreground: `cd /tmp/dk-0168 && dk serve --port 7768`, and open http://127.0.0.1:7768/planning in a 1440 px wide window. Keep a second terminal in `/tmp/dk-0168`, with `dk` defined, for the CLI steps.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. On the Planning page, find Sprint one's five rows and the Backlog's one row: expect every row to be one line, the same height as ABC-0003 "Keep the sort when the board reloads", which has no labels.
2. ABC-0002 "Move the drawer's document tabs…": expect the title to end in "…" and the `web`, `style-guide` and `components` chips right-aligned at the end of the title cell, their right edge lined up with ABC-0001's `cli` chip above, and the column, priority, assignee and points cells lined up with every other row.
3. ABC-0004 "Take every shared prop…": expect `web`, `style-guide`, `lint` and a gray "+1" chip. Hover "+1": expect the tooltip "label components".
4. Hover ABC-0002's title: expect the tooltip to show the whole title, "Move the drawer's document tabs into the ticket's own route so a reload keeps the open document".
5. In the Backlog, ABC-0005 "Run diskette serve…": expect `cli`, `mcp`, `server` and "+2"; hover "+2" and expect "labels web and docs".
6. Click the `style-guide` chip on ABC-0002: expect ABC-0002 to open in the drawer, as a click anywhere on the row does.
7. In the open drawer, look at the Labels field: expect `web`, `style-guide` and `components` with their full names and their close buttons, as before this change. Close the drawer with Escape. Open the Board (the sidebar's Board link): expect ABC-0002's and ABC-0004's cards to show every label in full, as before. Go back to the Planning page.
8. Press Tab until a Sprint one row is focused, then Down to reach ABC-0004: expect the focus ring around the one-line row, the chips inside it, and no Tab stop on a chip. Open its row menu with Shift+F10: expect the menu as before; close it with Escape.
9. Switch to the dark theme (the gear in the top bar opens Settings, then Theme, Dark, then Close) and hover ABC-0004: expect the chips and the "+1" text readable; the "+1" box blends into the hover fill, as the points badge does. Switch back to light.
10. Narrow the window to 390 px (or use the browser's device toolbar at 390 by 844): expect each row's three lines to be one line each, titles ending in "…"; ABC-0002's third line to read Todo, `web`, `style-guide` and a third chip cut with "…" before the row's end; ABC-0004's to read Done, `web`, `style-guide`, `lint` (whole or cut with "…") and "+1"; and no sideways scroll. Widen back to 1440 px.
11. With a screen reader, or the browser's accessibility inspector, check ABC-0004's row button name: expect "Feature ABC-0004 Take every shared prop from its props factory, and lint components for hand-written ones labels web, style-guide, lint, and components Done Medium priority assigned to Ari Lane 3 points".
12. In the second terminal run `dk edit ABC-0006 --label web --label cli --label docs --label mcp`: expect ABC-0006 "Filter the Planning page" to change from `web`, `cli`, `docs` to `web`, `cli`, `docs` and "+1" within a few seconds, with no reload.
13. Run `dk edit ABC-0003 --title "Keep the sort and the filters when the board reloads after a change from another browser or an agent"`: expect ABC-0003's row to show the new title within a few seconds, ending in "…", still one line.

### Cleanup

1. Stop the board with Ctrl+C in the first terminal.
2. Run `rm -rf /tmp/dk-0168` and `cd /storage/development/lioneil/diskette && git checkout main && make build`.
