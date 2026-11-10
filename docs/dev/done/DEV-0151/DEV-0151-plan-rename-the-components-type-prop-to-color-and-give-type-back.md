# Rename the components' type prop to color and give type back to the native input and button types

**Code:** DEV-0151 · **Type:** feature · **Spec:** [DEV-0151-spec-rename-the-components-type-prop-to-color-and-give-type-back.md](DEV-0151-spec-rename-the-components-type-prop-to-color-and-give-type-back.md) · **Ticket:** [DEV-0151-ticket-rename-the-components-type-prop-to-color-and-give-type-back.md](DEV-0151-ticket-rename-the-components-type-prop-to-color-and-give-type-back.md)

The contextual color prop `type` becomes `color` across `web/`, `TextField` and `Button` take the native `type`, the clashing `color` props of `Sheet`, `Toolbar`, `Divider` and `StatusDot` take new names, and the `codrasil/coding` guide follows through a pull request.

## Code grounding

- Rename: `web/src/props/makeTypeProps.js` to `web/src/props/makeColorProps.js`: the factory declares `color`.
- Modify: `web/src/composables/useVariant.js`: `typeAttrs` becomes `colorAttrs`, `{ 'data-color': props.color }`.
- Modify: `web/src/styles/app.css`: the `[data-type='…']` blocks (from line 134) become `[data-color='…']`, and every `--type*` read follows (30 places).
- Modify, the components that spread the factory: `containers/Chip.vue`, `containers/Sheet.vue`, `containers/Toolbar.vue`, `controls/Button.vue`, `controls/ControlField.vue`, `controls/SearchInput.vue`, `controls/TextArea.vue`, `feedback/Badge.vue`, `feedback/Banner.vue`, `feedback/InfoNote.vue`, `feedback/ProgressBar.vue`, `ticket/FieldChip.vue` (all under `web/src/components/`).
- Modify, components that read `--type*` or bind `data-type` without the factory: `feedback/Toaster.vue` (`:data-type="t.kind"`, line 28), `images/Avatar.vue`, `shells/LiveStatus.vue`, `shells/ReadOnlyBadge.vue`.
- Modify: `controls/TextField.vue`: `inputType` (line 26, bound at line 75) becomes `type`. Callers: `board/NewTicketModal.vue:61`, `planning/SprintDialog.vue:65,72`, `ticket/TicketMeta.vue:195,216` (`input-type="…"`).
- Modify: `controls/Button.vue`: a native `type` prop; the root's `:type="props.to || props.href ? undefined : 'button'"` (line 56) binds it.
- Modify: `display/Divider.vue`: `color` becomes `strong`; caller `board/BoardToolbar.vue:49`.
- Modify: `feedback/StatusDot.vue`: `color` becomes `bgColor`; callers `controls/RadioOption.vue:30`, `ticket/TicketStatus.vue:50`, `board/NewTicketModal.vue:89`, `board/ColumnStatus.vue:17`, `board/KanbanColumn.vue:79`, `containers/DropMenu.vue:154`, `sidebar/Sidebar.vue:65`.
- Modify, `Sheet`/`Toolbar` callers passing a fill as `color`: `shells/DrawerPanel.vue:27`, `shells/AppBar.vue:17`, `document/OutlineRail.vue:50`, `command/CommandPaletteTrigger.vue:25`, `sidebar/Sidebar.vue:41`, `planning/PlanningMainWindow.vue:105`, and any multi-line tag the sweep finds.
- Modify: every caller passing `type="…"` or `:type="…"` as a color (about 50, many on multi-line tags).
- Tests: `web/tests/makeTypeProps.test.js` to `makeColorProps.test.js`; `typeAndVariantSet.test.js` to `colorAndVariantSet.test.js`; `useMerge.test.js`, `useVariant.test.js`, `Banner.test.js`, `Button.test.js`, `Sheet.test.js`, `TextField.test.js`, `Toolbar.test.js` follow.
- Guide (other repository): `/storage/development/codrasil/coding/vue/components.md` (lines 269, 325 to 383, 388 to 460), `vue/composables.md` (lines 522 to 617), `vue/styling.md` (lines 340 to 366).

## Confidence

- One implementer does the whole `web/` rename: `Sheet`'s contextual `color` and its fill `color` cannot coexist, and the guard fails while `Divider` or `StatusDot` declares a `color` outside the set, so the pieces cannot land in separate tasks without a broken tree between them.
- A component that stops declaring `type` lets a caller's `type="error"` fall through to its root as an HTML attribute, with no warning and no color. The sweep therefore ends with a search of every `type=` and `:type=` on a capitalised tag in `web/src`, multi-line tags included.
- `BodyEditor.vue`'s `ul[data-type='taskList']` is TipTap's attribute (the task list extension writes it) and stays.
- Rejected: keeping a `type` alias for the color during a transition. Nothing outside `web/` uses these components.
- Untested while planning: no code here was run.

## Global Constraints

- Values: `color` is `default`, `primary`, `info`, `success`, `warning`, `error`, default `default` (a component's own default passes through the factory argument, as `ProgressBar` passes `primary` today). `variant` is unchanged.
- Names: `makeColorProps`, `colorAttrs`, `data-color`, `--color`, `--color-label`, `--color-tint`, `--color-tint-hover`, `--on-color`, `bgColor` (prop) / `bg-color` (attribute), Divider `strong`. Class names that carry a renamed prop follow it: `sheet-color-surface` becomes `sheet-bg-color-surface` with `--sheet-bg-color`, `divider-color-strong` becomes `divider-strong`.
- Stays: `TypeGlyph`'s `ticketType`, `ControlSelection`'s `kind`, the toaster's `kind` field, TipTap's `data-type='taskList'`, `--status-dot-color`, `Sheet`'s `borderColor`.
- No visible change: every computed style stays the same.
- No process vocabulary (ticket codes, "spec", "plan", "task") in source, tests or commit messages. No attribution trailer of any kind on commits.

## Phase 1: Rename in the web board

### Task 1: Rename the color prop and free `type`

**Kind:** core (`Button` and `TextField` change behaviour; the rest is a mechanical rename)
**Breaking cases:** a `Button` with `href` and `type="submit"` must render no `type` attribute (link case, targets binding the native type on an anchor); a caller on a multi-line tag that still passes `type="warning"` to `Badge` must be found by the closing search (targets the silent fall-through).

**Files:** every file in Code grounding under `web/`.

**Interfaces:**
- Produces: `makeColorProps(overrides?) => { color: { type: String, default: 'default', validator } }`, merging overrides with `useMerge` as `makeTypeProps` does today.
- Produces: `useVariant(props, name) => { variantClass, colorAttrs }`, with `colorAttrs` the computed `{ 'data-color': props.color }`.
- Produces: `Button` prop `type: { type: String, default: 'button', validator: (value) => ['button', 'submit', 'reset'].includes(value) }`.
- Produces: `TextField` prop `type: { type: String, default: 'text' }`.

- [x] **Step 1: Failing tests for the native types.** In `web/tests/Button.test.js`: a Button renders `type="button"` by default; `type="submit"` renders `type="submit"`; a Button with `href` and `type="submit"` renders no `type` attribute. In `web/tests/TextField.test.js`: `type="number"` renders `input[type=number]`; no `type` renders `input[type=text]`.
- [x] **Step 2: Run them, watch them fail:** `cd web && npx vitest run tests/Button.test.js tests/TextField.test.js`. The submit case fails on the assertion (the root hard-codes `button`), and the number case fails on the assertion (the prop is `inputType`). Record the `Failure seen` lines.
- [x] **Step 3: Rename the vocabulary.** Rename the factory file and its test with `git mv`, rename `typeAttrs`, `data-type`, the five `--type*` properties and every reader, the component props and every color caller, the guard file (it filters `component.props?.color` and checks `color`), and the tests listed in Code grounding. `Sheet` and `Toolbar` take `bgColor` for the fill; `Divider` takes `strong`; `StatusDot` takes `bgColor`. Update each prop's JSDoc comment to the new name.
- [x] **Step 4: Native types.** `TextField` binds `props.type`; its callers pass `type="number"` and `type="date"`. `Button` binds `props.to || props.href ? undefined : props.type`.
- [x] **Step 5: Closing search.** Run, from `web/`, and fix every hit that is a color: `grep -rnE "makeTypeProps|typeAttrs|data-type|--type|--on-type|inputType|input-type" src tests` (only `BodyEditor.vue`'s `taskList` and `useSingleLine`'s `event.inputType`, a DOM `InputEvent` field, may remain); then list every `type=` and `:type=` attribute inside a component tag whose name starts with a capital, multi-line tags included (a small Node script over `src/**/*.vue` that walks each `<Capitalised …>` tag to its `>` is fine to write in the scratch directory, never in the repo), and confirm each is a native `TextField` or `Button` type.
- [x] **Step 6: Run the checks:** `cd web && npm run lint && npm test && npm run build`, all exit 0.
- [x] **Step 7: Commit:** `git add -A web && git commit -m "refactor(web): name the components' contextual color prop color and give type back to inputs and buttons"`.

### Testing

- [x] **Unit** · `web/tests/Button.test.js` (default, submit, link), `web/tests/TextField.test.js` (number, text), `web/tests/colorAndVariantSet.test.js` (every `color` and `variant` takes the shared set), `web/tests/useVariant.test.js` (`colorAttrs`).
- [x] **Feature** · N/A: the web board has no feature-level test harness; the running-board checks are in Manual.
- [x] **Verification** · Spec VP-1 and VP-2: the closing grep prints only TipTap's `taskList` rules and `useSingleLine`'s `event.inputType`; on the served board the drawer's points field is `input[type=number]` and the sprint dialog's Start and End are `input[type=date]`; lint, 983 tests and the build pass.

##### Manual *(covers VP-1, VP-2)*
1. From `web/`, run the Step 5 grep: only `BodyEditor.vue`'s `taskList` line and `useSingleLine.js`'s `event.inputType` print.
2. Build the CLI and serve a scratch copy of this repository in the foreground: `go build -o /tmp/diskette ./cmd/diskette`, copy the repository to a scratch directory, then from it `/tmp/diskette serve` and open the printed URL.
3. Open any ticket's drawer: the points field is `input[type=number]` (check in the browser's element inspector).
4. Open Planning, then the new sprint dialog: both date fields are `input[type=date]`.
5. Stop the server with Ctrl+C.

## Phase 2: The coding guide

### Task 2: Rename the vocabulary in the `codrasil/coding` Vue guide

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: a text change; the guide's own checks (`cspell`, Markdown lint if configured) run in Step 3.

**Files:**
- Modify: `/storage/development/codrasil/coding/vue/components.md`, `vue/composables.md`, `vue/styling.md`, and any other file under `vue/` or `javascript/` a search for `makeTypeProps`, `typeAttrs`, `data-type`, `--type`, `--on-type`, `inputType` or `type="` (as a color) finds.

- [x] **Step 1: Branch** in `/storage/development/codrasil/coding` from an up-to-date `origin/main`: `git fetch origin && git switch -c docs/vue-color-prop origin/main`. Leave the untracked `HANDOFF.md` alone.
- [x] **Step 2: Rewrite.** `type` (the color) becomes `color` in every rule, example, heading and anchor link (`#type-and-variant-mean-the-same-on-every-component` becomes `#color-and-variant-mean-the-same-on-every-component`, and every link to it follows). `makeTypeProps` becomes `makeColorProps`, `typeAttrs` becomes `colorAttrs`, `data-type` becomes `data-color`, the five properties become `--color`, `--color-label`, `--color-tint`, `--color-tint-hover`, `--on-color`. In `components.md` item 1 of "A component takes … from the shared set", the example of a prop that takes another name becomes a ticket's `ticketType` and a radio's `kind`, and the sentence says `type` is the HTML attribute of an input or a button, as in Vuetify's `VTextField` and `VBtn`. Add the neutral fill: a sheet or toolbar's neutral background is `bgColor`, Vuetify's name. The prose rules apply: one paragraph per line, no em or en dashes, no negative parallelisms.
- [x] **Step 3: Check:** run the repository's own checks if it has them (look for a `package.json`, `cspell.json` and `install.test.sh`; run `npx cspell --no-progress "**/*.md"` and `bash install.test.sh`).
- [x] **Step 4: Commit:** `git commit -am "docs(vue): name the contextual color prop color and leave type to the HTML attribute"`. Do not push; the controller pushes and opens the pull request.

### Testing

- [x] **Unit** · N/A: documentation.
- [x] **Feature** · `bash install.test.sh` in the guide repository passes.
- [x] **Verification** · Spec VP-4: codrasil/coding#11 merged, reinstalled in fa099b7; `components.md` has 0 `makeTypeProps` and 8 `makeColorProps`.

##### Manual *(covers VP-4)*
1. After the pull request merges: `cd /storage/development/codrasil/coding && git switch main && git pull`.
2. `./install.sh /storage/development/lioneil/diskette` (reinstalls the stacks recorded in `docs/wiki/coding/.coding`, `vue javascript`).
3. `grep -c makeTypeProps /storage/development/lioneil/diskette/docs/wiki/coding/vue/components.md` prints `0`, and `grep -c makeColorProps` prints a number above 0.
4. Commit the reinstall on the diskette branch: `git add docs/wiki/coding && git commit -m "docs: reinstall the coding guides"`.

## User Testing Guide

*Rehearsed 2026-11-10: Setup driven once, 1 step corrected and re-driven (the scratch copy and the board's URL). The walkthrough is a visual comparison against `main`, which only you can judge.*
*Needs you: Walkthrough steps 1 to 5 (the look in both themes).*

### Setup
1. Build the board and the CLI from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Copy the repository to a scratch folder and serve it in the foreground: `rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette serve --port 7791`, then open http://127.0.0.1:7791/board.

### Walkthrough *(covers VP-3)*
1. With the light theme, compare against `main`: the app bar and sidebar fills, the toolbar's vertical divider next to the filters, the column status dots in the lanes and the sidebar, the buttons (solid, soft, ghost), the badges, the drawer's field chips, a banner, a toast (move a ticket), the live status pill and the read-only badge.
2. Open the drawer: the status button's dot and the points and date fields look as before.
3. Open the new ticket modal and the sprint dialog: the fields, the lane dots and the buttons look as before.
4. Open Settings: the radio options (a theme or density choice) look and select as before.
5. Switch to the dark theme in Settings and repeat steps 1 to 4.

### Cleanup
1. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.
