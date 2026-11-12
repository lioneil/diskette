# Show every field in the drawer in a fixed order, assignee first

Feature plan. Spec: `DEV-0063-spec-show-every-field-in-the-drawer-in-a-fixed-order-assignee.md`, in this folder.

## Code grounding

- Modify: `web/src/composables/useTicketFields.js`: `OPTIONAL`, `ADD_LABEL`, `ADD_ICON` and `isSet` at the top; `menus` (its `add` key), `CHIP`, `chips`, `slotAfter`, `refocus`, `place`, `closePop`, `add` and `openField` in `useTicketFields`; the JSDoc `@returns` block and the returned object.
- Modify: `web/src/components/ticket/TicketMeta.vue`: the `.ticket-meta-fields` row (the Type, Priority and Assignee `FieldChip`s, the `v-for="c in chips"` chip and the dashed Add chip), the imports, the destructured `add`, the header comment and the `.ticket-meta-unassigned` style.
- Modify: `web/tests/useTicketFieldsOpen.test.js`: the `setup` helper, the test "opens the labels popover from Add while the ticket has no labels" and the `describe('the Add menu')` block.
- Read only: `web/src/components/ticket/FieldChip.vue`: `shortcut` prop, `tip` computed and the `aria-keyshortcuts` binding, which already give the tooltip key and the attribute.
- Modify: `internal/domain/update.go` (`Edit`, `Update`), `internal/httpserver/writes.go` (`editRequest` and the PATCH handler's `domain.Edit`), `internal/mcpserver/tools.go` (the edit input struct and its `domain.Edit`), `internal/cli/edit.go` (the `--points` flag): clearing points.
- Test: `internal/domain/domain_test.go`, `internal/httpserver/writes_test.go`, `internal/mcpserver/server_test.go`, `internal/cli/edit_test.go`, `web/tests/useTicketFieldsOpen.test.js`.
- Create: `web/src/components/containers/PageBody.vue`, `web/src/components/containers/DescriptionItem.vue`, `web/src/components/ticket/TicketStamps.vue`, `web/src/components/ticket/TicketMetaList.vue`, `web/src/composables/useTicketBodyLayout.js`: the card beside the description.
- Modify: `web/src/components/containers/DescriptionList.vue` (`size`, `align`), `web/src/components/ticket/FieldChip.vue` (`flush`), `web/src/components/ticket/ItemDetail.vue` (the `TicketMeta` and `BodyEditor` lines in the body's template).
- Read only: `web/src/composables/useDrawerShortcuts.js`: `A`, `P` and `L` call `fields.value?.openField('assignee' | 'priority' | 'labels')`; unchanged.

## Confidence notes

- The popover chips stay one `v-for` over `chips` (`TicketMeta.vue`, today's loop); writing six chips out was rejected because it repeats the popover chip markup three times.
- The tooltip key comes from `FieldChip`'s existing `shortcut` prop, as `TicketBreadcrumbs.vue` passes `shortcut="S"` and `shortcut="Shift+E"`; no new prop.
- `watch(chips, place)` stays: a chip still changes width when set or cleared, so an open popover must follow it.
- Untested at plan time: none of the code below has run; each task's tests and the browser walkthrough check it.

## Global Constraints

- The row's order, exactly: Assignee, Priority, Points, Due date, Labels, Type.
- Placeholder texts, exactly: "Unassigned", "No priority", "No points", "No due date", "No labels", in `--text-dim` through one class, `.ticket-meta-placeholder`.
- Accessible names of empty fields, exactly: "Assignee: Unassigned", "Priority: None", "Points: none", "Due: none", "Labels: none". Names of set fields are unchanged: "Points: 5 points", "Due: <formatDay>", "Labels: ui, drawer".
- An empty Priority has no `PriorityMark`. Points and Labels have no glyph. Due keeps `IconCalendar` set or empty.
- `shortcut` "A" on Assignee, "P" on Priority, "L" on Labels; none on Points, Due date or Type.
- Every chip in the row keeps `variant="ghost"`.
- Visible changes the user approved, and no others: the new order; the dim placeholders (an empty Priority reads "No priority" with no mark, where it read a bold "None"); no Add chip; the "(A)", "(P)" and "(L)" tooltip keys; the card of label and value rows with the stamps as its last rows, under the title below a 680 px drawer, and the same rows in a 248 px full-height side pane from 680 px (since 2026-11-12, the only wide layout; the description never wraps round the fields, and Settings has no Fields choice); the description's focus ring is an accent outline.
- Clearing points, exactly: domain `Edit.ClearPoints bool` removes the `points:` key; `ClearPoints` with `Points` is refused as a validation error "give points or clear them, not both"; HTTP `"points": null` clears and an absent `points` keeps; MCP `clear_points` (jsonschema "remove the story points"); CLI `--points ""` clears, help "story points, or empty to clear", a value that is not a whole number refused as a validation error "points must be a whole number"; the drawer sends `{ points: null }` with the toast "<CODE> has no points".
- The card, exactly: a `Sheet` with `border`, `rounded="small"`, `bg-color="surface"`, padding 6px 12px; rows in a `DescriptionList` `size="small"`, `align="center"`, `gap="x-small"`, `column-gap="small"`, columns `76px minmax(0, 1fr)` (one pair) or `64px minmax(0, 1fr) 64px minmax(0, 1fr)` (two pairs); terms Assignee, Priority, Points, Due date, Labels, Type, then a `Divider` and the stamps (Opened, Updated); every value chip `flush` and `block` (it fills its cell). The description (`.body-editor`) has no top padding, so it starts level with the card. In the side pane from a drawer width of 680 px (not on a phone); under the title, two pairs from 460 px, one pair below 460 px or on a phone. Links, Documents and Comments outside the `PageBody`, full width.
- Componentize: the layout is `PageBody` (containers), a term and its value is `DescriptionItem` (containers), the stamps are `TicketStamps` (ticket), and both lists are `TicketMetaList` (ticket), which holds the list settings, the column strings and rows at least 28 px tall (34 px on a phone).
- An open popover keeps the place it opened at while its chip grows or shrinks, and follows the chip when the drawer body scrolls, the drawer is resized or the card changes layout. The divider and the stamps show only when the ticket has a stamp. The whole Opened stamp is `--text-dim`. No layout or repeated markup written inline in `ItemDetail.vue` or `TicketMeta.vue`.
- Code and comments name no ticket codes, tasks or specs. Commits are Conventional Commits subjects with no trailer and no attribution of any kind.

## Phase 1: Every field in a fixed order

### Task 1: The fields composable always gives the three popover chips

**Kind:** core (the field data the drawer shows and the popover anchoring)
**Breaking cases:** a ticket with no points, no due date and no labels must still give three chips with the placeholders (empty input, targets the filter that dropped unset fields); `openField('labels')` on a ticket with no labels must open the popover from the Labels chip with no Add chip in the DOM (targets the Add fallback)

**Files:**
- Modify: `web/src/composables/useTicketFields.js`
- Test: `web/tests/useTicketFieldsOpen.test.js`

**Interfaces:**
- Consumes: `chipOf(field: string) -> Element | null` (queries `[data-field="<field>"]` under `els.root`); `showPop(field: string, opener: Element | null) -> void`.
- Produces: `chips: ComputedRef<Array<{ field: 'points' | 'due' | 'labels', text: string, label: string, empty: boolean, color?: 'error' | 'default' }>>`; `menus: ComputedRef<{ type, priority, assignee }>` (no `add`); no `add` in the returned object.

- [x] **Step 1: Rewrite the tests.** In `web/tests/useTicketFieldsOpen.test.js`:
  - `setup(fields, writes)` takes ticket overrides: the ticket is `{ code: 'DEV-0010', column: 'done', type: 'feature', priority: 'Medium', labels: [], ...fields }`, and the root always holds `<button data-field="priority">`, `<button data-field="points">`, `<button data-field="due">` and `<button data-field="labels">`, with no `add` button. Update the existing calls: `setup([])` becomes `setup({})`, and `setup(['Quality-of-Life'])` becomes `setup({ labels: ['Quality-of-Life'] })`.
  - Replace "opens the labels popover from Add while the ticket has no labels" with "opens the labels popover from the empty labels chip": `setup({})`, `openField('labels')`, then `expect(fields.pop.value).toEqual({ field: 'labels', opener: document.querySelector('[data-field="labels"]') })`.
  - Replace the `describe('the Add menu')` block with `describe('the popover fields')`, same `beforeEach` and `afterEach`, holding:

```js
it('gives the points, due date and labels chips with placeholders while they are empty', () => {
  const fields = setup({});
  expect(fields.chips.value).toEqual([
    { field: 'points', text: 'No points', label: 'Points: none', empty: true },
    { field: 'due', text: 'No due date', label: 'Due: none', empty: true },
    { field: 'labels', text: 'No labels', label: 'Labels: none', empty: true },
  ]);
});

it('gives the set values in the same order', () => {
  const fields = setup({ points: 5, due: '2099-01-27', labels: ['ui', 'drawer'] });
  const [points, due, labels] = fields.chips.value;
  expect(points).toEqual({ field: 'points', text: '5 points', label: 'Points: 5 points', empty: false });
  expect(due).toMatchObject({ field: 'due', text: 'Due Jan 27', empty: false, color: 'default' });
  expect(due.label.startsWith('Due: ')).toBe(true);
  expect(labels).toEqual({ field: 'labels', text: '', label: 'Labels: ui, drawer', empty: false });
});

it('has no Add menu', () => {
  const fields = setup({});
  expect(fields.menus.value).not.toHaveProperty('add');
  expect(fields.add).toBeUndefined();
});
```

- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useTicketFieldsOpen.test.js`. Expect the three new tests and the empty-labels test to fail on their assertions (today `chips` is empty for an unset ticket, `menus.add` exists, and `openField('labels')` with no Add chip opens from `null`). Record the first failing assertion as `Failure seen`.
- [x] **Step 3: Implement** in `web/src/composables/useTicketFields.js`:
  - Replace `OPTIONAL` with `const FIELDS = ['points', 'due', 'labels'];` and the comment "The fields edited in the popover, in the order their chips show." Delete `ADD_LABEL`, `ADD_ICON`, `isSet` and the `IconCalendar`, `IconHash` and `IconTag` imports.
  - `menus` returns `{ type, priority, assignee }` only.
  - `CHIP` gives an `empty` flag and the placeholder when unset:

```js
const CHIP = {
  points: (t) =>
    t.points == null
      ? { text: 'No points', label: 'Points: none', empty: true }
      : { text: pointsText(t.points), label: `Points: ${pointsText(t.points)}`, empty: false },
  due: (t) =>
    !t.due
      ? { text: 'No due date', label: 'Due: none', empty: true }
      : {
          text: `Due ${shortDay(t.due)}`,
          label: `Due: ${formatDay(t.due)}`,
          empty: false,
          color: !t.resolved && t.due < today() ? 'error' : 'default',
        },
  labels: (t) =>
    t.labels?.length
      ? { text: '', label: `Labels: ${t.labels.join(', ')}`, empty: false }
      : { text: 'No labels', label: 'Labels: none', empty: true },
};
```

  - `chips` is `FIELDS.map((f) => ({ field: f, ...CHIP[f](ticket()) }))`.
  - Delete `slotAfter` and `add`. `refocus` focuses `chipOf(field)`; `place` anchors on `chipOf(pop.value.field) || pop.value.opener`; `closePop(true)` focuses `chipOf(shown.field) || shown.opener`. `openField`: scroll the chip into view, then `labels` calls `showPop('labels', chip)` when the popover is not already on labels, and other fields click the chip; drop the `else add('labels')` branch. Reword the comments that mention Add: "After a change the focus goes back to the field's chip." and "A drawer key opens a field's editor as a click on its chip would; the labels open their popover from their chip." Keep the comment on `watch(chips, ...)` true: "A chip's width changes as its field is set or cleared, so the popover follows its anchor."
  - Update the JSDoc: the summary says the chips are the three fields edited in the popover, set or empty; `menus` lists `type`, `priority` and `assignee`; `chips` is `Array<{ field: string, text: string, label: string, empty: boolean, color?: 'error' | 'default' }>`; drop `add` from the `@returns` block and from the returned object.
- [x] **Step 4: Run them, watch them pass:** the same command passes, then `npx vitest run` passes in full. `TicketMeta.vue` still references `add` and `menus.add` until Task 2, so run `npm run lint` and `npm run build` after Task 2.
- [x] **Step 5: Commit:** `git add web/src/composables/useTicketFields.js web/tests/useTicketFieldsOpen.test.js && git commit -m "feat(web): give the drawer's points, due date and labels chips whether set or empty"`.

### Task 2: The fields row in a fixed order with placeholders

**Kind:** peripheral (template and style)
**Breaking cases:** a ticket with no priority (a hand-written file without `priority:`) must show a dim "No priority" with no mark (empty input, targets the `PriorityMark` and the bold "None"); setting then clearing a due date on the same ticket must leave every chip in place (a sequence of edits, targets chips appearing and disappearing)

**Files:**
- Modify: `web/src/components/ticket/TicketMeta.vue`

**Interfaces:**
- Consumes: `chips: Array<{ field: 'points' | 'due' | 'labels', text: string, label: string, empty: boolean, color?: 'error' | 'default' }>`; `menus: { type, priority, assignee }`; `FieldChip` props `field`, `variant`, `label`, `items`, `readOnly`, `expanded`, `color`, `shortcut` and events `pick`, `step`, `open`.

- [x] **Step 1: Reorder the row.** Inside `Flex.ticket-meta-fields`, in this order:
  1. The Assignee `FieldChip`, as today plus `shortcut="A"`; its empty text uses `class="ticket-meta-placeholder"`.
  2. The Priority `FieldChip`, plus `shortcut="P"`. The prepend is `<PriorityMark v-if="ticket.priority" :level="prio" />`. Its content is `<strong class="ticket-meta-priority">{{ ticket.priority }}</strong>` when `ticket.priority` is set, else `<Block tag="span" class="ticket-meta-placeholder">No priority</Block>`.
  3. The `v-for="c in chips"` `FieldChip`, keeping `:key`, `:color`, `variant="ghost"`, `:field`, `:label`, `:expanded`, `:read-only` and `@open="togglePop(c.field)"`, adding `:shortcut="c.field === 'labels' ? 'L' : null"`, and dropping `:items`, `@pick` and `@step` (no popover chip has a menu). The `IconCalendar` prepend stays on `due`. Content: `LabelChip`s when `c.field === 'labels' && !c.empty`; `<Block tag="span" class="ticket-meta-placeholder">{{ c.text }}</Block>` when `c.empty`; else `{{ c.text }}`.
  4. The Type `FieldChip`, unchanged, moved from first to last.
- [x] **Step 2: Remove the Add chip** (the dashed `FieldChip field="add"`), the `IconPlus` import and `add` from the destructured `useTicketFields` result.
- [x] **Step 3: Styles and comment.** Rename `.ticket-meta-unassigned` to `.ticket-meta-placeholder` (`color: var(--text-dim)`). The header comment reads: "The ticket's fields as one wrapping row of chips under the title, in a fixed order whether set or empty, then a quiet line of who opened it and when."
- [x] **Step 4: Check:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build` all pass. `grep -n "ticket-meta-unassigned\|IconPlus\|menus.add" src/components/ticket/TicketMeta.vue` prints nothing.
- [x] **Step 5: Commit:** `git add web/src/components/ticket/TicketMeta.vue && git commit -m "feat(web): show the drawer's fields in a fixed order with placeholders and no Add menu"`.

Covered by: User Testing Guide steps 2 to 9.

### Testing

- [x] **Unit** · `web/tests/useTicketFieldsOpen.test.js`: empty ticket gives three placeholder chips; set ticket gives `5 points`, `Due Jan 27` and `Labels: ui, drawer`; no `menus.add` and no `add`; L opens labels from the empty Labels chip.
- [x] **Feature** · N/A: the web board has no component-mount tests for the drawer; the running board is checked under Manual.
- [x] **Verification** · Spec VP-1 and VP-2: tick only after each Verified when holds (use the `verification` skill). Rehearsed on the running board on 2026-11-11. Read-only on a second device and the look in both themes: Needs you, in the User Testing Guide.

##### Manual *(covers VP-1, VP-2)*
1. `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build`: all pass (VP-1).
2. Drive the User Testing Guide below at 1440 px and 390 px (VP-2).

## Phase 2: Clearing points

### Task 3: Clear points in the domain, the API, MCP and the CLI

**Kind:** core (ticket data written to disk through every entry point)
**Breaking cases:** `PATCH` with `{"title":"x"}` must keep points while `{"points":null}` clears them (absent against null, targets a decoder that treats both as nil); `edit --points ""` on a ticket with no points must succeed and leave no `points:` key (an already-empty field, targets a write of an empty int)

**Files:**
- Modify: `internal/domain/update.go`, `internal/httpserver/writes.go`, `internal/mcpserver/tools.go`, `internal/cli/edit.go`
- Test: `internal/domain/domain_test.go`, `internal/httpserver/writes_test.go`, `internal/mcpserver/server_test.go`, `internal/cli/edit_test.go`

**Interfaces:**
- Consumes: `func (s *Service) Update(code string, e Edit) (api.Ticket, error)`; `func (d *Doc) Delete(key string)` in `internal/store/doc.go`; `fail.New(fail.Validation, message, hint string) error`.
- Produces: `domain.Edit` gains `ClearPoints bool`; `editRequest.Points` becomes a nullable int that records whether `points` was present and whether it was `null`; the MCP edit input gains ``ClearPoints bool `json:"clear_points,omitempty" jsonschema:"remove the story points"` ``.

- [x] **Step 1: Tests first.** Mirror each file's existing edit tests:
  - domain: an `Edit{ClearPoints: true}` on a ticket with `points: 3` leaves the file with no `points:` line and `Get` returns `Points == nil`; `Edit{Points: &five, ClearPoints: true}` returns a `fail.Validation` error with the message "give points or clear them, not both" and leaves the file unchanged.
  - HTTP: `PATCH /api/v1/tickets/{code}` with `{"points":null}` answers 200 with no `points` in the ticket; with `{"title":"Renamed"}` the ticket keeps its points; with `{"points":"x"}` answers 400.
  - MCP: the edit tool with `clear_points: true` clears the points.
  - CLI: `edit CODE --points ""` clears; `edit CODE --points 8` sets 8; `edit CODE --points abc` fails with "points must be a whole number".
- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette && go test ./internal/domain/ ./internal/httpserver/ ./internal/mcpserver/ ./internal/cli/`. Each new test fails on its assertion (a compile error for a missing field does not count: add the field first, unused, then run). Record the first as `Failure seen`.
- [x] **Step 3: Implement.**
  - `internal/domain/update.go`: `ClearPoints bool` on `Edit`, documented "ClearPoints removes the points; it cannot be given with Points."; the check joins the others before the write; the write is `if e.ClearPoints { d.Delete("points") }` next to the `SetInt`. Update the `Edit` comment so it states that points are cleared with `ClearPoints`.
  - `internal/httpserver/writes.go`: a small type for `editRequest.Points` with `UnmarshalJSON` that sets a `present` flag, and on `null` leaves the value nil; the handler passes `Points` when a number came and `ClearPoints` when `null` came. `createRequest` is unchanged.
  - `internal/mcpserver/tools.go`: `ClearPoints` on the edit input, passed to `domain.Edit`.
  - `internal/cli/edit.go`: `--points` becomes a string flag with the help "story points, or empty to clear"; when changed, "" sets `e.ClearPoints`, a whole number sets `e.Points`, anything else returns `fail.New(fail.Validation, "points must be a whole number", "")`. Negative numbers still reach `checkPoints`.
- [x] **Step 4: Run them, watch them pass:** the same command, then `gofmt -l .` prints nothing, `go vet ./...` and `go test ./...` pass.
- [x] **Step 5: Commit:** `git commit -m "feat: clear a ticket's points from the CLI, MCP and the API"`.

### Task 4: Clear points from the drawer

**Kind:** core (what the drawer writes)
**Breaking cases:** an empty field saved on a ticket with no points must send nothing and put the draft back (an already-empty field, targets a needless write); a field holding only spaces must count as empty (input away from convenient values)

**Files:**
- Modify: `web/src/composables/useTicketFields.js` (`savePoints`)
- Test: `web/tests/useTicketFieldsOpen.test.js`

**Interfaces:**
- Consumes: `writes.setFields(code: string, fields: object, toast: string) -> void`; `draft.value.points: string`; `closePop(refocusChip: boolean) -> void`.

- [x] **Step 1: Tests first**, in a new `describe('saving the points')` with the file's `beforeEach` and `afterEach`: with `setup({ points: 3 }, writes)`, open the points popover (`fields.togglePop('points')`), set `fields.draft.value.points = '  '`, call `fields.savePoints()`, and expect `writes.setFields` to have been called with `('DEV-0010', { points: null }, 'DEV-0010 has no points')` and `fields.pop.value` to be `null`; with `setup({}, writes)` and the same steps, expect `setFields` not to have been called.
- [x] **Step 2: Run them, watch the first fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useTicketFieldsOpen.test.js`; record `Failure seen`.
- [x] **Step 3: Implement:** in `savePoints`, when the trimmed text is empty and the input reports no `badInput`: if the ticket has points, send ``writes.setFields(t.code, { points: null }, `${t.code} has no points`)`` and `closePop(true)`; otherwise keep today's reset and select. Update the function's comment to say an empty field clears the points.
- [x] **Step 4: Run them, watch them pass**, then `npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [x] **Step 5: Commit:** `git commit -m "feat(web): clear a ticket's points from the drawer"`.

### Testing

- [x] **Unit** · Go: the domain clear and refusal, HTTP null against absent, MCP `clear_points`, CLI `--points ""` and `abc`; web: `savePoints` with an empty field.
- [x] **Feature** · N/A: the HTTP tests above run the real handler and store; the drawer is checked in the User Testing Guide.
- [x] **Verification** · Spec VP-3: tick only after its Verified when holds.

##### Manual *(covers VP-3)*
1. `cd /storage/development/lioneil/diskette && gofmt -l . && go vet ./... && go test ./... && cd web && npx vitest run`: all pass.
2. On the scratch board in `/tmp/diskette-board` (set up in the User Testing Guide's Setup), run `/tmp/diskette edit DEV-0063 --points ""`, then `grep -c '^points:' "$(/tmp/diskette find DEV-0063 | cut -f2)"` prints 0. Put it back with `/tmp/diskette edit DEV-0063 --points 5`.

## Phase 3: The fields card beside the description

### Task 5: The layout rule and the building blocks

**Kind:** core (the layout rule decides where the fields are at every drawer width)
**Breaking cases:** widths 459, 460, 679 and 680 must give one pair, two pairs, two pairs and the side (inputs at the edges, targets an off-by-one comparison); a phone at 1000 px must give one pair and no side (the phone flag over the width, targets a rule that reads the width alone)

**Files:**
- Create: `web/src/composables/useTicketBodyLayout.js`, `web/src/components/containers/PageBody.vue`, `web/src/components/containers/DescriptionItem.vue`
- Modify: `web/src/components/containers/DescriptionList.vue`, `web/src/components/ticket/FieldChip.vue`, `web/src/composables/useTicketFields.js` (`CHIP`)
- Test: `web/tests/useTicketBodyLayout.test.js`, `web/tests/PageBody.test.js`, `web/tests/DescriptionItem.test.js`, `web/tests/FieldChip.test.js`, `web/tests/useTicketFieldsOpen.test.js`

**Interfaces:**
- Produces: `useTicketBodyLayout({ width: MaybeRefOrGetter<number>, phone: MaybeRefOrGetter<boolean> }) -> { beside: ComputedRef<boolean>, columns: ComputedRef<1 | 2> }`, where `beside = !phone && width >= 680` and `columns = beside || phone || width < 460 ? 1 : 2`.
- Produces: `PageBody` props `beside: Boolean` (default false), `asideWidth: String` (default `'232px'`); slots `aside` and default.
- Produces: `DescriptionItem` props `term: String`, `muted: Boolean`; default slot.
- Produces: `DescriptionList` props `size: 'default' | 'small'` (default `'default'`; `small` sets `font-size: var(--fs-xs)`) and `align: 'stretch' | 'start' | 'center' | 'baseline'` (default `'stretch'`; sets `align-items`).
- Produces: `FieldChip` prop `flush: Boolean`.
- Produces: each entry of `chips` from `useTicketFields` gains `term`: `'Points'`, `'Due date'` or `'Labels'`.

- [x] **Step 1: Tests first.**
  - `useTicketBodyLayout.test.js`: width 459 gives `{ beside: false, columns: 1 }`, 460 gives `{ false, 2 }`, 679 gives `{ false, 2 }`, 680 gives `{ true, 1 }`, and `phone: true` at 1000 gives `{ false, 1 }`.
  - `PageBody.test.js` (happy-dom, mount like `web/tests/Toolbar.test.js`): the aside slot's element comes before the default slot's in the DOM; with `beside` the root's `--grid-template` style is `minmax(0, 1fr) 232px`; without it there is no `--grid-template`.
  - `DescriptionItem.test.js`: inside a `DescriptionList`, renders a `dt` with the term and a `dd` with the slot; `muted` gives the term `description-term-muted`.
  - `FieldChip.test.js`: `flush` adds `field-chip-flush`.
  - `useTicketFieldsOpen.test.js`: the three chips' `term` are `Points`, `Due date`, `Labels`.
- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useTicketBodyLayout.test.js tests/PageBody.test.js tests/DescriptionItem.test.js tests/FieldChip.test.js tests/useTicketFieldsOpen.test.js`. A missing file is not a failure: add each new file as an empty stub first. Record the first assertion failure as `Failure seen`.
- [x] **Step 3: Implement.**
  - `useTicketBodyLayout.js`: the two computeds above with `toValue`, the 680 and 460 as named constants with a one line comment each, and JSDoc as in `useTicketMeta.js`.
  - `PageBody.vue`: a `Grid` (`template` and `gap` props: `x-large` when beside, `large` when not) holding `Block.page-body-aside` then `Block.page-body-main`. When beside, the aside is `grid-column: 2; grid-row: 1; position: sticky; top: 16px; align-self: start` and the main is `grid-column: 1; grid-row: 1; min-width: 0`. The top comment says the aside comes first in the DOM so it is reached first, and is drawn on the right when beside.
  - `DescriptionItem.vue`: `div.description-item` with `display: contents`, holding `DescriptionTerm :muted` with the term and `DescriptionDetails` with the slot.
  - `DescriptionList.vue`: the two props, as classes `description-list-small` and `description-list-align-<value>` (or one more custom property, following the file's `style` computed).
  - `FieldChip.vue`: `.field-chip-flush { margin-inline-start: -8px }` and `.field-chip-flush.field-chip-prepended { margin-inline-start: -5px }`, the prop documented "Pulls the chip left by its own padding, so its content starts at the edge of the text around it."
  - `useTicketFields.js`: `term` in each `CHIP` entry and in the `chips` JSDoc type.
- [x] **Step 4: Run them, watch them pass**, then `npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [x] **Step 5: Commit:** `git commit -m "feat(web): add the page body layout, description items and flush field chips"`.

### Task 6: The fields card in the drawer

**Kind:** peripheral (template and style)
**Breaking cases:** a ticket with four labels in the side card must wrap the labels inside the Labels row (a long value in a narrow column, targets a chip that does not wrap); dragging the drawer from 480 px to 760 px and back must move the card beside the description and back under the title without a reload, with the popover still opening from its chip (a sequence of resizes, targets a layout decided once)

**Files:**
- Create: `web/src/components/ticket/TicketStamps.vue`
- Modify: `web/src/components/ticket/TicketMeta.vue`, `web/src/components/ticket/ItemDetail.vue`
- Test: `web/tests/TicketStamps.test.js`, `web/tests/TicketMeta.test.js`

**Interfaces:**
- Consumes: `useTicketBodyLayout`, `PageBody`, `DescriptionItem`, `DescriptionList` `size` and `align`, `FieldChip` `flush` and `chips[].term`, with the signatures in Task 5; `useTicketMeta(ticket) -> { prio, stamps: ComputedRef<Array<{ label: string, iso: string }>> }`; `stack.ticket.width: ComputedRef<number>` and `isPhone` in `ItemDetail.vue`.
- Produces: `TicketMeta` prop `columns: 1 | 2` (default 2); `TicketStamps` props `ticket` and `columns: 1 | 2`.

- [x] **Step 1: TicketStamps.** `DescriptionList size="small" align="center" :columns` (the same two column strings as the card), one `DescriptionItem :term="s.label" muted` per stamp. The Opened row, when the ticket has a reporter, shows the reporter's small `Avatar`, the name, ", " and the `RelativeTime`; every other row shows the `RelativeTime`. The times keep today's dotted underline (`.ticket-meta-time` moves here as `.ticket-stamps-time`), and the text is `--text-dim`. Test: the Opened row holds the reporter's name and the Updated row a time.
- [x] **Step 2: The card.** In `TicketMeta.vue` the root `Block` becomes `Sheet ref="rootBox" border rounded="small" bg-color="surface" role="group" aria-label="Ticket fields" class="ticket-meta"` (`padding: 6px 12px`), keeping `@focusout="flushStep"`. Inside, `Flex direction="column" gap="small"` holds a `DescriptionList size="small" align="center" gap="x-small" column-gap="small"` with `columns` `'76px minmax(0, 1fr)'` for 1 and `'64px minmax(0, 1fr) 64px minmax(0, 1fr)'` for 2, a `Divider`, and `TicketStamps`. The list holds, in order, `DescriptionItem term="Assignee" muted`, `term="Priority"`, one per `chips` entry with `:term="c.term"`, and `term="Type"`, each wrapping today's `FieldChip` with `flush` added; every other chip prop, slot and event is unchanged. The labels `Flex` inside the Labels chip gains `wrap`. Remove `Flex.ticket-meta-fields`, the stamps `Flex`, `.ticket-meta-fields`, `.ticket-meta-stamps` and its media query. The header comment describes the card. The `Teleport` popover is unchanged. Update `TicketMeta.test.js` for the card: the terms read Assignee, Priority, Points, Due date, Labels, Type, Opened, Updated in order, and `columns: 1` sets the one pair template.
- [x] **Step 3: The body.** In `ItemDetail.vue`, `const layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone })`, and the `TicketMeta` and `BodyEditor` lines become `PageBody :beside="layout.beside.value"` with `<template #aside><TicketMeta ref="fields" :ticket="shown" :writes="writes" :columns="layout.columns.value" /></template>` and the `BodyEditor` as its default slot. The Links, Documents and Comments sections stay after it, outside it. `ref="fields"` keeps working for `useDrawerShortcuts`.
- [x] **Step 4: Check:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [x] **Step 5: Commit:** `git commit -m "feat(web): show the drawer's fields in a card beside the description"`.

Covered by: `TicketStamps.test.js`, `TicketMeta.test.js`, User Testing Guide steps 1, 2 and 9 to 11.

### Testing

- [x] **Unit** · the layout rule at 459, 460, 679, 680 and on a phone; `PageBody` order and template; `DescriptionItem`; `FieldChip` `flush`; the chips' `term`; `TicketStamps`; the card's terms and columns.
- [x] **Feature** · N/A: the board is checked running, in the User Testing Guide.
- [x] **Verification** · Spec VP-4, and VP-1 and VP-2 again for the card: tick only after each Verified when holds. Rehearsed on the running board on 2026-11-11 at 760, 480 and 390 px. Read-only on a second device and the look in both themes: Needs you, in the User Testing Guide.

##### Manual *(covers VP-4)*
1. `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build`: all pass.
2. Drive User Testing Guide steps 1, 2 and 9 to 11 at 760 px, 480 px and 390 px.

## Phase 4: The side pane only

Since Phase 3, two later changes floated the card inside the description (placement `wrap`) and added a Settings choice between that and a full-height side pane (placement `pane`). This phase removes the wrap and the choice: from a 680 px drawer the fields are always in the side pane, and below 680 px or on a phone they are the full width card under the title. The pane, its 248 px width, the `top` card and the thresholds stay as they are.

Code grounding for this phase:
- Modify: `web/src/composables/useTicketBodyLayout.js`: `useTicketBodyLayout` loses its `editing` and `setting` inputs and its `wrap` result; `columns` tops out at 2.
- Modify: `web/src/components/containers/PageBody.vue`: the `placement` prop loses `wrap`; the `bleedBlock` and `bleedInline` props, the `--page-body-bleed-*` style entries, `.page-body-aside-wrap`, `.page-body-footer-clear` and the root's `display: flow-root` go; the header comment describes `top` and `pane` only.
- Modify: `web/src/components/ticket/ItemDetail.vue`: the `useFieldsLayout` import and call, `isEditing`, and the `bleed-block`/`bleed-inline` attributes and their comment on `PageBody`.
- Modify: `web/src/components/ticket/BodyEditor.vue`: `defineExpose({ edit, isEditing })` becomes `defineExpose({ edit })`; `.body-editor-editable:focus-visible` goes back to an outline.
- Modify: `web/src/components/ticket/TicketMetaList.vue`, `web/src/components/ticket/TicketMeta.vue`, `web/src/components/ticket/TicketStamps.vue`: `columns` is `1 | 2`; the 3 entry of `TEMPLATES` goes.
- Modify: `web/src/components/document/Markdown.vue`: the `display: flow-root` rule for `p:has(> img:only-child)` and `.markdown-diagram`, with its comment.
- Modify: `web/src/components/settings/SettingsModal.vue`: the `useFieldsLayout` import and call and the "Ticket drawer" `SettingsSection`.
- Modify: `web/src/preferences.js`: the `drawerFields` entry and its comment.
- Delete: `web/src/composables/useFieldsLayout.js`, `web/tests/useFieldsLayout.test.js`.
- Test: `web/tests/useTicketBodyLayout.test.js`, `web/tests/PageBody.test.js`, `web/tests/SettingsModal.test.js`, `web/tests/TicketMetaList.test.js`, `web/tests/TicketMeta.test.js`.
- Keep: `requestAnimationFrame` in `openField` in `web/src/composables/useTicketFields.js` (an open menu closes on any scroll, in every layout); the `pane` CSS in `PageBody.vue`; `DrawerBody.vue`'s published `--drawer-body-padding-*`; `FieldChip.vue`.

Confidence: every removal traces to the `wrap` placement or the Settings choice. The grep at plan time found no other reader of `isEditing` on the `BodyEditor` ref than `ItemDetail.vue:99`, no other reader of `useFieldsLayout` than `ItemDetail.vue` and `SettingsModal.vue`, and no other `columns` value of 3 in the ticket components than `useTicketBodyLayout`'s. `TicketTitle.vue` and `useTitleEdit.js` have their own `isEditing`, unrelated. Untested at plan time: none of this has run.

### Task 7: The layout rule and the page body without the wrap

**Kind:** core (the layout rule decides where the fields are at every drawer width)
**Breaking cases:** widths 459, 460, 679 and 680 give `top` 1, `top` 2, `top` 2 and `pane` 1 (inputs at the edges, targets an off-by-one comparison); a phone at 1000 px gives `top` 1 (the phone flag over the width, targets a rule that reads the width alone)

**Files:**
- Modify: `web/src/composables/useTicketBodyLayout.js`, `web/src/components/containers/PageBody.vue`, `web/src/components/ticket/ItemDetail.vue`, `web/src/components/ticket/BodyEditor.vue`, `web/src/components/ticket/TicketMetaList.vue`, `web/src/components/ticket/TicketMeta.vue`, `web/src/components/ticket/TicketStamps.vue`, `web/src/components/document/Markdown.vue`
- Test: `web/tests/useTicketBodyLayout.test.js`, `web/tests/PageBody.test.js`, `web/tests/TicketMetaList.test.js`, `web/tests/TicketMeta.test.js`

**Interfaces:**
- Produces: `useTicketBodyLayout({ width: MaybeRefOrGetter<number>, phone: MaybeRefOrGetter<boolean> }) -> { placement: ComputedRef<'top' | 'pane'>, columns: ComputedRef<1 | 2> }`, where

```js
const placement = computed(() => (!toValue(phone) && toValue(width) >= PANE_WIDTH ? 'pane' : 'top'));
const columns = computed(() => (placement.value === 'top' && !toValue(phone) && toValue(width) >= TWO_PAIR_WIDTH ? 2 : 1));
```

  with `PANE_WIDTH = 680` (rename of `WRAP_WIDTH`, comment "From this drawer width the fields leave the top for a side pane.") and `TWO_PAIR_WIDTH = 460` unchanged.
- Produces: `PageBody` props `placement: 'top' | 'pane'` (default `'top'`, validator `['top', 'pane']`) and `asideWidth: String` (default `'232px'`, documented as the width of the whole pane in the `pane` placement); slots `header`, `aside`, default, `footer`.
- Produces: `TicketMetaList`, `TicketMeta` and `TicketStamps` prop `columns: 1 | 2` (default 2). `TEMPLATES` is `{ 1: '76px minmax(0, 1fr)', 2: '64px minmax(0, 1fr) 64px minmax(0, 1fr)' }`.

- [x] **Step 1: Tests first.**
  - `useTicketBodyLayout.test.js`: replace the file's cases with: 459 gives `{ placement: 'top', columns: 1 }`, 460 gives `{ 'top', 2 }`, 679 gives `{ 'top', 2 }`, 680 gives `{ 'pane', 1 }`, 1200 gives `{ 'pane', 1 }`, `phone: true` at 1000 gives `{ 'top', 1 }`; and a reactive case: a `ref(480)` width changed to 760 moves `placement` from `top` to `pane` and back when set to 480.
  - `PageBody.test.js`: `PLACEMENTS` is `['top', 'pane']`; delete every `wrap` case, the "passes the bleed to the CSS" test and any assertion on `page-body-footer-clear`; keep the DOM order test (header, aside, main, footer in every placement) and the `pane` tests; add one asserting `mount({ placement: 'top' })` has no `page-body-pane` class and its aside has no `page-body-aside-pane` class.
  - `TicketMetaList.test.js`: delete the `columns: 3` case at line 32.
  - `TicketMeta.test.js`: delete any `columns: 3` case (none at plan time; check).
- [x] **Step 2: Run them, watch them fail:** `npx --prefix /storage/development/lioneil/diskette/web vitest run --root /storage/development/lioneil/diskette/web tests/useTicketBodyLayout.test.js tests/PageBody.test.js`. Expect the 680 case to fail with `placement: 'wrap'` against `'pane'`. Record it as `Failure seen`.
- [x] **Step 3: Implement.**
  - `useTicketBodyLayout.js`: the two computeds above; the JSDoc drops `editing` and `setting` and reads the result as "whether the fields run across the top or are in the side pane, and how many label and value pairs a row of them holds".
  - `PageBody.vue`: drop the `wrap` placement, both bleed props, the two `--page-body-bleed-*` style entries, the `page-body-wrap` and `page-body-aside-wrap` class bindings, `.page-body-aside-wrap`, `.page-body-footer-clear` and its binding, and `.page-body { display: flow-root }`. Change `.page-body-aside:not(.page-body-aside-wrap):not(.page-body-aside-pane)` to `.page-body-aside:not(.page-body-aside-pane)`. Rewrite the header comment to: the four parts in DOM order; `top` puts the aside across the full width above the main content with the footer below both; `pane` as the comment's existing second paragraph says it. Keep every `pane` rule unchanged.
  - `ItemDetail.vue`: remove the `useFieldsLayout` import, `isEditing` and the `fieldsSetting` line; `const layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone });`. On `PageBody`, remove `bleed-block="7px"`, `bleed-inline="11px"` and the comment above it about the hover box; keep `:placement` and `:aside-width="layout.placement.value === 'pane' ? '248px' : '232px'"`.
  - `BodyEditor.vue`: `defineExpose({ edit });`. Replace the `.body-editor-editable:focus-visible` rule and the two comment lines above it with `.body-editor-editable:focus-visible { outline: var(--focus-width) solid var(--accent); outline-offset: var(--focus-offset); }`.
  - `TicketMetaList.vue`, `TicketMeta.vue`, `TicketStamps.vue`: the `columns` prop type `1 | 2`; the 3 entry of `TEMPLATES` removed; the comments that say "three" (the `TicketMetaList` header "one, two or three pairs", the `TicketMeta` header "two when columns is 2 or three when it is 3") say one or two.
  - `Markdown.vue`: remove the rule `.markdown :deep(p:has(> img:only-child)), .markdown :deep(.markdown-diagram) { display: flow-root; }` and its two comment lines.
- [x] **Step 4: Run them, watch them pass**, then the whole web check: `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test`, `npm --prefix /storage/development/lioneil/diskette/web run build`, each as its own command.
- [x] **Step 5: Commit:** `git commit -m "refactor(web): drop the wrapped fields card from the ticket drawer"`.

### Task 8: No fields choice in Settings

**Kind:** peripheral (a Settings section and its stored preference)
**Breaking cases:** a browser that saved `diskette.drawer.fields` as `wrap` opens a 760 px drawer with the side pane (a stale saved value, targets a leftover reader); the Settings modal opened, closed and opened again shows Board and no "Ticket drawer" section (reused state, targets a section rendered from a cached setting)

**Files:**
- Modify: `web/src/components/settings/SettingsModal.vue`, `web/src/preferences.js`
- Delete: `web/src/composables/useFieldsLayout.js`, `web/tests/useFieldsLayout.test.js`
- Test: `web/tests/SettingsModal.test.js`

**Interfaces:**
- Consumes: nothing new. After Task 7, `ItemDetail.vue` no longer imports `useFieldsLayout`.

- [x] **Step 1: SettingsModal.** Remove the `useFieldsLayout` import (line 20), `const { setting: fieldsSetting } = useFieldsLayout();` (line 29) and the whole `SettingsSection title="Ticket drawer"` with its `RadioGroup` and two `RadioOption`s. Remove any import only that section used (check `RadioGroup` and `RadioOption` against the Done column group, which also uses them).
- [x] **Step 2: Tests.** In `SettingsModal.test.js`, remove the `fields = …useFieldsLayout()` setup line and its variable, and replace `describe('SettingsModal Ticket drawer section')` with one test: no `section` `h3` reads "Ticket drawer", and no radio is labelled "Wrapped in the description" or "In a side pane".
- [x] **Step 3: Remove the preference.** Delete `drawerFields: 'diskette.drawer.fields'` and its comment line from `PREFERENCES` in `preferences.js`, then `git rm web/src/composables/useFieldsLayout.js web/tests/useFieldsLayout.test.js`.
- [x] **Step 4: Check:** Grep `web/src` and `web/tests` for `useFieldsLayout`, `drawerFields`, `drawer.fields`, `bleed`, `page-body-wrap`, `'wrap'` and `Ticket drawer`: no hits, other than `wrap` as a `Flex` prop. Then `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test`, `npm --prefix /storage/development/lioneil/diskette/web run build`, each as its own command.
- [x] **Step 5: Commit:** `git commit -m "refactor(web): remove the drawer fields choice from Settings"`.

Covered by: `SettingsModal.test.js`, User Testing Guide steps 9, 10, 12 and 13.

### Testing

- [x] **Unit** · the layout rule at 459, 460, 679, 680, 1200 and on a phone, and reactive across a resize; `PageBody` with `top` and `pane` only; `TicketMetaList` one and two pairs; `SettingsModal` with no Ticket drawer section.
- [x] **Feature** · N/A: the board is checked running, in the User Testing Guide.
- [x] **Verification** · Spec VP-5, and VP-4 again for the pane: tick only after each Verified when holds. On 2026-11-12: lint clean, lint:rules 247/247, vitest 124 files and 1068 tests passed, build ok; the grep of `web/src` for the removed names found none; the User Testing Guide steps 1 to 15 driven on a scratch board at 760, 480 and 390 px and in the dark theme, all passing. The look in both themes and the read-only board on a second device: Needs you.

##### Manual *(covers VP-5)*
1. `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test` and `npm --prefix /storage/development/lioneil/diskette/web run build`, each as its own command: all pass.
2. Drive User Testing Guide steps 1, 9 to 13 at 760 px, 480 px and 390 px, in both themes.

## Phase 5: Status in the fields, in a new order

Decided with the user on 2026-11-12: the Status dropdown leaves the drawer header and becomes a row of the fields, in the side pane and in the card alike, and the rows read Type, Status, Priority, Assignee, Points, Due date, Labels, then the divider and the stamps.

Code grounding for this phase:
- Modify: `web/src/components/ticket/TicketMeta.vue`: the rows inside `TicketMetaList` are reordered to Type, Status, Priority, Assignee, then the `chips` loop (Points, Due date, Labels); a new `DescriptionItem term="Status" muted` holds `<TicketStatus :ticket="ticket" :writes="writes" flush block />`; the header comment names the order.
- Modify: `web/src/components/ticket/TicketStatus.vue`: the comment "The ticket's status in the drawer header" says the status is a row of the ticket's fields; the `@media (max-width: 760px)` rule that caps `.ticket-status-title` at `12ch` goes, since the row has the room.
- Modify: `web/src/components/ticket/ItemDetail.vue`: the `TicketStatus` import, the `<TicketStatus v-if="shown" ref="status" … />` in `DrawerHeader`, `const status = useTemplateRef('status');` and `status` in the `useDrawerShortcuts({ … })` call.
- Modify: `web/src/composables/useDrawerShortcuts.js`: `move: onTicket(() => fields.value?.openField('column'))`; the `status` parameter, its JSDoc entry and its destructuring go.
- Test: `web/tests/useDrawerShortcuts.test.js` (the three `deps.status.value.open` assertions at lines 128, 154 and 181 become `deps.fields.value.openField` called with `'column'`, and the `status` dep goes from the test's `deps`), `web/tests/TicketMeta.test.js` (the order and the read-only status).
- Removed after review: `TicketStatus`'s exposed `open()` and `web/src/composables/useTicketStatus.js`, which the move to `openField('column')` left with no caller; `web/tests/TicketStatus.test.js` opens the menu by clicking the chip.
- Keep: `FieldChip.vue`, whose root carries `data-field` so `openField('column')` finds the Status chip with `chipOf` (`useTicketFields.js`, `chipOf`).

Confidence: `TicketStatus`'s root is `FieldChip` and `TicketStatus` declares no `inheritAttrs: false`, so `flush` and `block` passed to `TicketStatus` fall through to `FieldChip`'s props of the same names. `openField` (`useTicketFields.js`, `openField`) scrolls the chip into view and clicks it for every field but `labels`, so `openField('column')` opens the Status menu as `A` and `P` open theirs. Untested at plan time: none of this has run.

### Task 9: Status in the fields, in the new order

**Kind:** peripheral (where a chip is drawn and which key path opens it; the column menu and its save are unchanged)
**Breaking cases:** `M` on a ticket whose drawer body is scrolled to the bottom at 480 px opens the Status menu with the chip scrolled into view (the chip out of view, targets a key that opens a menu off screen); a read-only board shows the status as plain text in its row with no menu (a viewer without write access, targets a chip that keeps its menu)

**Files:**
- Modify: `web/src/components/ticket/TicketMeta.vue`, `web/src/components/ticket/TicketStatus.vue`, `web/src/components/ticket/ItemDetail.vue`, `web/src/composables/useDrawerShortcuts.js`
- Test: `web/tests/useDrawerShortcuts.test.js`, `web/tests/TicketMeta.test.js`

**Interfaces:**
- Consumes: `openField(field: string) => void`, exposed by `TicketMeta` (`defineExpose({ openField })`), reached in `useDrawerShortcuts` as `fields.value?.openField(field)`.
- Consumes: `TicketStatus` props `ticket: Detail` (required) and `writes` (default `null`); it is plain text when `useMeta().canWrite` is false.
- Produces: `useDrawerShortcuts({ ticket, docs, documents, cover, fields, description, menu, crumbs, copyLink, copyPath })`, with no `status`.

- [x] **Step 1: Tests.**
  - `useDrawerShortcuts.test.js`: the `M` cases call `deps.fields.value.openField` with `'column'` (at the three places that now assert `deps.status.value.open`), and the test's `deps` has no `status`.
  - `TicketMeta.test.js`: the `dt` terms read, in order, `Type`, `Status`, `Priority`, `Assignee`, `Points`, `Due date`, `Labels`; the Status row's chip carries `data-field="column"` and is a button with write access and plain text (no button) without it, as the file's existing read-only test sets up.
- [x] **Step 2: Implement** the Code grounding above. In `TicketMeta.vue` move the existing Type `DescriptionItem` to the top, then the new Status item, then the existing Priority and Assignee items in that order, then the `chips` loop. Remove only what the move orphans.
- [x] **Step 3: Check:** Grep `web/src` for `ref="status"` and `status.value`: no hits. Then `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test`, `npm --prefix /storage/development/lioneil/diskette/web run build`, each as its own command.
- [x] **Step 4: Commit:** `git commit -m "feat(web): show the status among the ticket's fields, type first"`.

Covered by: `useDrawerShortcuts.test.js`, `TicketMeta.test.js`, User Testing Guide steps 1, 2, 3, 7, 8, 9, 12 and 16.

### Testing

- [x] **Unit** · `M` calls `openField('column')`; `TicketMeta` rows in the new order, the status read-only without write access, and `openField('column')` on the mounted fields opens the Status menu.
- [x] **Feature** · N/A: the board is checked running, in the User Testing Guide.
- [x] **Verification** · Spec VP-6: tick only after each Verified when holds. On 2026-11-12: lint clean, lint:rules 247/247, vitest 124 files and 1070 tests passed, build ok; the User Testing Guide steps 1 to 15 driven on a scratch board at 760 and 480 px, 390 px in a 390 px frame, and in the dark theme, all passing. The read-only board on a second device: Needs you.

##### Manual *(covers VP-6)*
1. `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test` and `npm --prefix /storage/development/lioneil/diskette/web run build`, each as its own command: all pass.
2. Drive User Testing Guide steps 1, 2, 3, 7, 8, 9 and 12 at 760 px, 480 px and 390 px.

## User Testing Guide

*Rehearsed 2026-11-12, after the status moved into the fields: driven once, 0 steps corrected; step 7 now names the Todo column it picks. The 390 px check in step 12 was driven in a 390 px frame, since the window could not be resized.*
*Needs you: Walkthrough step 16 (a second device on your network, for the read-only board), and your own look at both themes in step 15.*

### Setup
1. Build the board and the CLI from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Copy the repository to a scratch folder, fill every field on DEV-0063, and take the priority off DEV-0005: `rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --assignee lioneil --priority High --points 5 --due 2026-11-03 --label ui --label drawer && sed -i '/^priority:/d' "$(/tmp/diskette find DEV-0005 | cut -f2)"`.
3. Serve it in the foreground: `/tmp/diskette serve --port 7791`, then open http://127.0.0.1:7791/board/DEV-0063.

### Walkthrough *(covers VP-2, VP-3, VP-4, VP-5, VP-6)*
1. DEV-0063's drawer opens at its default 480 px width. If it opens wider because a width was saved earlier, double-click the drawer's left edge (the thin handle between the board and the drawer) to reset it to 480 px. The header holds the breadcrumbs, the spec button, the menu and the close button, and no status. Under the title is a bordered card of rows, two label and value pairs per row: Type Feature (type glyph), Status with its column's dot and title, Priority High (priority mark, bold), Assignee lioneil (avatar), Points 5 points, Due date Due Nov 3 (calendar glyph, red because it is overdue), Labels with the ui and drawer label chips. After a divider: Opened, with the avatar, "lioneil" and a time, and Updated with a time. Every value starts at the same edge. No dashed Add chip. The description starts under the card.
2. Open http://127.0.0.1:7791/board/DEV-0005: the card's values read Feature, Backlog (with its dot), "No priority" (no mark), "Unassigned" (empty avatar), "No points", "No due date" (calendar glyph), "No labels". Every placeholder is in the dim text color, and the rows are in the same places as on DEV-0063.
3. Hover each chip on DEV-0005: the tooltips read "Type: Feature", "Status: Backlog (M)", "Priority: None (P)", "Assignee: Unassigned (A)", "Points: none", "Due: none", "Labels: none (L)".
4. Click "No points", type 8, press Enter: the toast confirms, the chip reads "8 points", and no chip appears, disappears or changes place in the order. Click it again, clear the field, press Enter: the toast reads "DEV-0005 has no points" and the chip reads "No points" again.
5. Click "No due date", set 27 November 2026 in the browser's date field (typed in its own order, such as 11/27/2026), press Enter: the chip reads "Due Nov 27" in the normal text color. Click it and press "Clear date": it reads "No due date" again, in the same place.
6. Press `L`: the labels popover opens under the "No labels" chip. Add the label `qa`, press Escape: the chip shows the `qa` label chip and focus is back on it. Press `L` again, remove `qa`, press Escape: "No labels" again.
7. Press `P`: the Priority menu opens; pick Low. The chip shows the Low mark and a bold "Low". Press `A` and click lioneil (the menu opens on the checked "Unassigned"): the avatar and "lioneil" show. Scroll the drawer body to the bottom and press `M`: the body scrolls the Status chip into view and its menu opens on the checked Backlog; pick Todo: the toast confirms and the chip shows Todo with its dot. Press `M` and pick Backlog to put it back.
8. Click the Type chip and press Escape to close its menu, so the focus is on the Type chip; the next Tabs go Status, Priority, Assignee, Points, Due date, Labels, in that order, each with the focus ring.
9. Drag the drawer's left edge until the drawer is about 760 px wide: the fields move into a side pane on the right, the full height of the drawer body, with a slightly darker fill, a 1 px border on its left and no card border, one pair per row, Type first and Status second. The title, the description, Links, Documents and Comments are in the left column, and no description text runs round or under the fields. Press `L`: the labels popover opens under the Labels chip in the pane; press Escape.
10. Open http://127.0.0.1:7791/board/DEV-0063, whose description is long, and scroll the drawer body to the bottom: the pane's fields stay at the top of the pane the whole way, past Links and Comments. Scroll back up. Add the labels `accessibility` and `keyboard` with `L`: the four labels wrap onto more lines inside the Labels row, and the popover stays where it opened. Remove `keyboard`, then `accessibility`, with their × buttons: the popover does not move between the two clicks, and the Labels row reads ui, drawer again.
11. Click the description's text: the editor opens in the left column and the pane stays where it is. Press Escape to close the editor. Click the Type chip, press Escape to close its menu, then press Tab until the description has the focus: it shows an accent outline ring round its text.
12. Drag the drawer back to 480 px: the fields are a bordered card under the title again, two pairs per row, and the description is under the card at the drawer's full width. Narrow the window to about 390 px: the card shows one pair per row in the same order, Type then Status first, the status title in full, and the page does not scroll sideways. Widen the window again.
13. Close the drawer, then open Settings from the account button at the bottom of the sidebar (with the drawer open, the first click only closes the drawer): it has no "Ticket drawer" section and no Fields choice. Close it. In the browser's developer console, run `localStorage.setItem('diskette.drawer.fields', 'wrap')` and reload the page, then drag the drawer to about 760 px: the fields are still in the side pane. Run `localStorage.removeItem('diskette.drawer.fields')`.
14. In a terminal in `/tmp/diskette-board`, run `/tmp/diskette edit DEV-0063 --points ""`: within a second, DEV-0063's Points chip reads "No points" on the open board without a reload. Run `/tmp/diskette edit DEV-0063 --points 5` to put it back.
15. Switch to the dark theme in Settings and repeat steps 1, 2 and 9: the card's border, the pane's fill and border, the labels and the placeholders are told apart and readable.
16. Read-only, on a second device such as a phone: stop the server, start it with `/tmp/diskette serve --port 7791 --host <this machine's LAN address>` (find it with `hostname -I`), and open `http://<LAN address>:7791/board/DEV-0005` on the other device: the same card with the same rows in the same order, the values, the status among them, as plain text, with the placeholders, and none opens a menu or a popover; the header has no status.

### Cleanup
1. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.
