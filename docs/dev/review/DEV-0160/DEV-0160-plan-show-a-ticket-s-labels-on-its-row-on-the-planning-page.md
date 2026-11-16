# Show a ticket's labels on its row on the Planning page

**Goal:** each Planning row draws its ticket's labels as the card's small chips, after the title on desktop and after the column on a phone, and reads them after the title to a screen reader.

**Architecture:** One component changes. In `PlanningRow.vue` the title's grid cell becomes a wrapping `Flex` holding the title, a `VisuallyHidden` label phrase and an `aria-hidden` `Flex` of `LabelChip`s. At 760 px and below that `Flex` takes `display: contents`, and the chips' `Flex` takes a `labels` grid area on the row's third line.

**Tech stack:** Vue 3 single-file components, Vitest with happy-dom, the board's `containers/` and `ticket/` components.

## Global constraints

- Conventional Commits subject only, no trailer of any kind; no ticket code, task number or spec reference in source, tests or commit messages.
- No em dash or en dash anywhere, comments included.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px). The two new `Flex`es here pass `small` and `x-small`.
- Never add a class, a lint suppression or a rule exception only to make lint pass.
- Classes are named after the component in whole words: `planning-row-summary`, `planning-row-labels`, `planning-row-grid-labelled`. None exists in `web/src` today (`grep -rn "planning-row-summary\|planning-row-labels\|planning-row-grid-labelled" web/src` is empty).
- Every visible change is the one the approved mockup shows; any other visible difference is a regression.
- Check in a real browser before hand-off: hover, focus, an open row menu, the dark theme and 390 px.
- `cd web && npm run lint && npm run lint:rules && npm test && npm run build` pass.

## Code grounding

- Modify: `web/src/components/planning/PlanningRow.vue`: the template's title cell (`<Block tag="span" class="planning-row-title">`), the `ticket` prop's JSDoc, a new computed `labelsLabel`, and the scoped styles (`.planning-row-title`, `.planning-row-status` and the `@media (max-width: 760px)` block).
  - Props: none added. The `ticket` prop's JSDoc gains `labels` in its field list.
  - Reuse: `LabelChip` (`web/src/components/ticket/LabelChip.vue`) in a `Flex wrap gap="x-small"`, as `KanbanCard.vue` draws its labels in its template; `VisuallyHidden` for the spoken phrase, as the row already does for the type, priority, assignee and points. No list helper existed (`useFormat.js` had `count` and `cap` only). The phrase is `listed(items, noun)` in `useFormat.js`, built on one module-level `Intl.ListFormat`, because the repo's `local/no-littering` lint rule refuses a multi-statement computed in a component; `labelsLabel` is `listed(props.ticket.labels, 'label')`.
  - Tier and composition: molecule, unchanged tier. New children: a `Flex tag="span" wrap align="center" gap="small"` (`.planning-row-summary`) holding `Block tag="span"` (`.planning-row-title`, as today), `VisuallyHidden` and a `Flex tag="span" wrap gap="x-small" aria-hidden="true"` (`.planning-row-labels`) of `LabelChip size="small"`. Every element inside the row button is a `span`, since a button holds phrasing content only; `Chip.vue` renders a `Sheet tag="span"`.
  - Classes: `.planning-row-summary` (grid area `title`; `display: contents` at 760 px and below), `.planning-row-labels` (grid area `labels` at 760 px and below) and the grid modifier `.planning-row-grid-labelled` (line 3 areas with labels, on a phone), each searched in `web/src` and unused. `.planning-row-title` keeps `grid-area: title`, which takes effect only on a phone, where its parent is `display: contents`.
  - Events and docs: no emits; the `ticket` prop's JSDoc and the component's doc comment name the labels; `labelsLabel` gets a one-line comment, as `pointsLabel` has.
  - Icons: none.
  - Shared defaults: none changed.
  - Tests: extends `web/tests/PlanningRow.test.js` (the `accessibleName` helper and the `ticket` factory); core for the spoken name, peripheral for the layout.
  - Layers: web only. The server and `/api/v1` already send `labels` on every ticket (`usePlanningView.js` `menus`, key `label`, reads `t.labels` from the same rows); the CLI (`diskette edit --label`) and the MCP edit tool already change them; live updates reach the row through the same reactive ticket as its other fields.
- Test: `web/tests/PlanningRow.test.js`: the spoken phrase for none, one, two and three labels; one chip per label in order.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-7, AC-8, AC-9 | VP-1, VP-2, VP-4 | Task 1, `web/tests/PlanningRow.test.js`, User Testing Guide |
| US-2 | AC-6 | VP-3 | Task 1, `web/tests/PlanningRow.test.js` |
| US-3 | AC-1, AC-8 | VP-1, VP-4 | Task 1, User Testing Guide |

## Phase 0: Mockup and shape

The mockup at `docs/dev/in-progress/DEV-0160/progress/mockup/index.html` (gitignored) and the pseudo-code shape of `PlanningRow.vue` in `docs/dev/in-progress/DEV-0160/progress/shapes.md` are approved by the user before Task 1 starts. Approved on 2026-11-15.

## Phase 1: Labels on the row

One slice: the row draws and names the labels.

### Task 1: Labels in `PlanningRow.vue`

**Kind:** core for the spoken phrase (what a screen reader user hears); peripheral for the layout
**Breaking cases:** three labels give "labels web, cli, and docs" while one gives "label web" (targets a phrase that always pluralises or joins with commas only); a ticket whose `labels` is missing or an empty array draws no chip, no phrase and no extra line (targets a `v-if` on `ticket.labels` alone, which is true for `[]`)

**Files:**

- Modify: `web/src/components/planning/PlanningRow.vue`
- Test: `web/tests/PlanningRow.test.js`

**Interfaces:**

- Consumes: `LabelChip` props `label: string` (required), `size: 'small' | 'default'`; `VisuallyHidden` with a default slot; `Flex` props `tag`, `wrap`, `align`, `gap`; the row's `ticket` object, now read for `labels?: string[]`.
- Produces: `labelsLabel: ComputedRef<string>`, empty when the ticket has no labels.

The phrase, since the singular and the join are the decision, in `useFormat.js` (the lint rule `local/no-littering` keeps the logic out of the component):

    const LIST_FORMAT = new Intl.ListFormat('en', { type: 'conjunction' });
    const listed = (items, noun) => {
      if (!items?.length) return '';
      return `${noun}${items.length === 1 ? '' : 's'} ${LIST_FORMAT.format(items)}`;
    };

and in `PlanningRow.vue`:

    /** The ticket's labels as a phrase, "label web" or "labels web and cli", for the row's name. */
    const labelsLabel = computed(() => listed(props.ticket.labels, 'label'));

The phone rules, added inside the `@media (max-width: 760px)` block after today's areas, which stay for a row with no labels:

    .planning-row-summary { display: contents; }
    .planning-row-labels { grid-area: labels; }
    .planning-row-grid.planning-row-grid-labelled {
      grid-template-areas:
        'glyph code . priority assignee points'
        'title title title title title title'
        'status status labels labels labels labels';
    }
    .planning-row-grid-labelled .planning-row-status { min-width: 0; }

The labelled rule must win over today's `.planning-row-grid.planning-row-grid-handled` areas for a handled row: check its specificity and order, and that a handled, labelled row on a phone takes the labelled areas.

- [x] **Step 1: Write the failing tests.** In `web/tests/PlanningRow.test.js`, in the `PlanningRow accessible name` describe:
  - `names one label after the title`: `ticket({ type: 'bug', labels: ['web'] })` gives `Bug T-1 A title label web Todo high priority unassigned`.
  - `names two and three labels as one phrase`: `labels: ['web', 'cli']` gives `... A title labels web and cli Todo ...`; `labels: ['web', 'cli', 'docs']` gives `... A title labels web, cli, and docs Todo ...`.
  - `has no label phrase or chip without labels`: `labels: []` gives `Bug T-1 A title Todo high priority unassigned`, and `root.querySelectorAll('.chip').length` is 0.
  - `draws one chip per label in order`: `labels: ['web', 'cli', 'docs']` gives chip texts `['web', 'cli', 'docs']` from `root.querySelectorAll('.planning-row-labels .chip')`.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/PlanningRow.test.js`: the label tests fail on the name, which has no phrase, and on the chip count.
- [x] **Step 3: Implement.** In `PlanningRow.vue`, import `LabelChip` from `@/components/ticket/LabelChip.vue`; add `labelsLabel`; replace the title `Block` with the `Flex` `.planning-row-summary` (`tag="span" wrap align="center" gap="small"`) holding the title `Block`, `<VisuallyHidden v-if="labelsLabel">{{ labelsLabel }}</VisuallyHidden>`, and `<Flex v-if="labelsLabel" tag="span" wrap gap="x-small" aria-hidden="true" class="planning-row-labels">` with `<LabelChip v-for="l in ticket.labels" :key="l" :label="l" size="small" />`. Add `'planning-row-grid-labelled': labelsLabel` to the `Grid`'s class list. In the styles, give `.planning-row-summary` `grid-area: title` and `min-width: 0` as well (the title `Block` keeps `min-width: 0`, `overflow-wrap: anywhere` and `grid-area: title`); add the phone rules above. Update the component's doc comment and the `ticket` prop's JSDoc to name the labels.
- [x] **Step 4: Run them, watch them pass.** `cd web && npx vitest run tests/PlanningRow.test.js`, then `npm run lint && npm run lint:rules && npm test && npm run build`.
- [x] **Step 5: Check in a browser.** Build with `make build` at the repo root, serve the scratch project from the User Testing Guide's Setup on a free port in the foreground, and look at the Planning page at 1440 px and 390 px, light and dark, with a row hovered, a row focused with the keyboard and a row menu open. Compare with the approved mockup. Stop the server before reporting.
- [x] **Step 6: Commit.** `feat(web): show a ticket's labels on its Planning row`

### Testing

- [x] **Unit** · `web/tests/PlanningRow.test.js`: the four tests above, and the three existing name tests unchanged.
- [x] **Feature** · N/A: the row's data and live updates are unchanged code; the browser check and the User Testing Guide cover the layout.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4.

##### Manual *(covers VP-1, VP-2, VP-4)*

1. Run the User Testing Guide's Setup steps 1 to 3 with port 7760.
2. Open http://127.0.0.1:7760/planning at 1440 px; expect the chips described in the Walkthrough steps 2 to 5.
3. Resize to 390 px; expect the chips after the column on each labelled row's third line and no sideways scroll.
4. Switch to the dark theme and hover each labelled row; expect readable chips.
5. Run `dk edit ABC-0001 --label web --label server` in the second terminal; expect the row to show `web` and `server` with no reload.
6. Cleanup: stop the server with Ctrl+C and `rm -rf /tmp/dk-0160`.

## User Testing Guide

*Rehearsed 2026-11-15: driven once, 4 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. Build the binary with the web app from the branch, and define `dk` for it, in every terminal you use:

   ```bash
   cd /storage/development/lioneil/diskette && git checkout feature/DEV-0160-planning-row-labels && make build
   dk() { /storage/development/lioneil/diskette/diskette "$@"; }
   ```

2. Make a scratch project with an active sprint holding tickets with no label, one label and several labels, and a labelled ticket in the Backlog:

   ```bash
   rm -rf /tmp/dk-0160 && mkdir /tmp/dk-0160 && cd /tmp/dk-0160 && git init -q && git config user.email tester@example.com && git config user.name Tester && dk init --key ABC
   dk team add ari --name "Ari Lane" && dk whoami ari
   dk sprint new "Sprint one" && dk sprint start SPRINT-0001
   dk new "Roll serve to the next free port" --type feature --priority Medium --points 2 --assignee ari --label web --column in-progress --sprint SPRINT-0001
   dk new "Move the drawer's document tabs into the ticket's own route so a reload keeps the open document" --type task --priority High --points 5 --label web --label server --label docs --column todo --sprint SPRINT-0001
   dk new "Keep the sort when the board reloads" --type bug --priority Low --points 1 --assignee ari --column review --sprint SPRINT-0001
   dk new "Filter the Planning page" --type feature --priority Medium --points 8 --label web --label cli --column done --sprint SPRINT-0001
   dk new "Run serve in the background" --type feature --priority Medium --points 5 --label cli --label mcp --label server --label web --column backlog
   git add -A && git commit -qm init
   ```

3. Start the board in the foreground: `cd /tmp/dk-0160 && dk serve --port 7760`, and open http://127.0.0.1:7760/planning in a 1440 px wide window. Keep a second terminal in `/tmp/dk-0160`, with `dk` defined, for the CLI step.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. On the Planning page, find Sprint one's four rows and the Backlog's one row.
2. ABC-0001 "Roll serve to the next free port": expect one `web` chip right after the title, on the title's line.
3. ABC-0002 "Move the drawer's document tabs…": expect `web`, `server` and `docs` chips on a line under the long title, inside the title's cell, with the column, priority and points cells lined up with the rows above and below.
4. ABC-0003 "Keep the sort when the board reloads": expect no chip and a one-line row, as before this change.
5. Open the Board (the sidebar's Board link) and compare ABC-0002's card: expect the same three chips with the same tints. Go back to the Planning page.
6. Click the `server` chip on ABC-0002: expect ABC-0002 to open in the drawer. Close the drawer with Escape.
7. Press Tab until a Sprint one row is focused (ABC-0001 is the first, about 26 presses from a fresh load), then Down to reach ABC-0002: expect focus to stay on the rows (the chips take no Tab stop) and the focused row to show its chips inside the focus ring.
8. Open ABC-0002's row menu with Shift+F10: expect the menu as today; close it with Escape.
9. Switch to the dark theme (the gear in the top bar opens Settings, then Theme, Dark, then Close) and hover ABC-0002 and ABC-0005: expect the chips readable on the hover background in both themes (switch back to light and hover again).
10. Narrow the window to 390 px (or use the browser's device toolbar at 390 by 844): expect each labelled row's chips on its third line after the column (ABC-0005's four chips fit on that line), ABC-0003 still three lines with no chip, and no sideways scroll.
11. With a screen reader, or the browser's accessibility inspector, check ABC-0002's row button name: expect "Task ABC-0002 Move the drawer's document tabs into the ticket's own route so a reload keeps the open document labels web, server, and docs Todo High priority unassigned 5 points" (the inspector's computed name).
12. In the second terminal run `dk edit ABC-0003 --label server`: expect ABC-0003 to show a `server` chip within a few seconds, with no reload.

### Cleanup

1. Stop the board with Ctrl+C in the first terminal.
2. Run `rm -rf /tmp/dk-0160` and `cd /storage/development/lioneil/diskette && git checkout main && make build`.
