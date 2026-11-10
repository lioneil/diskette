# Show every field in the drawer in a fixed order, assignee first

Feature plan. Spec: `DEV-0063-spec-show-every-field-in-the-drawer-in-a-fixed-order-assignee.md`, in this folder.

## Code grounding

- Modify: `web/src/composables/useTicketFields.js`: `OPTIONAL`, `ADD_LABEL`, `ADD_ICON` and `isSet` at the top; `menus` (its `add` key), `CHIP`, `chips`, `slotAfter`, `refocus`, `place`, `closePop`, `add` and `openField` in `useTicketFields`; the JSDoc `@returns` block and the returned object.
- Modify: `web/src/components/ticket/TicketMeta.vue`: the `.ticket-meta-fields` row (the Type, Priority and Assignee `FieldChip`s, the `v-for="c in chips"` chip and the dashed Add chip), the imports, the destructured `add`, the header comment and the `.ticket-meta-unassigned` style.
- Modify: `web/tests/useTicketFieldsOpen.test.js`: the `setup` helper, the test "opens the labels popover from Add while the ticket has no labels" and the `describe('the Add menu')` block.
- Read only: `web/src/components/ticket/FieldChip.vue`: `shortcut` prop, `tip` computed and the `aria-keyshortcuts` binding, which already give the tooltip key and the attribute.
- Modify: `internal/domain/update.go` (`Edit`, `Update`), `internal/httpserver/writes.go` (`editRequest` and the PATCH handler's `domain.Edit`), `internal/mcpserver/tools.go` (the edit input struct and its `domain.Edit`), `internal/cli/edit.go` (the `--points` flag): clearing points.
- Test: `internal/domain/domain_test.go`, `internal/httpserver/writes_test.go`, `internal/mcpserver/server_test.go`, `internal/cli/edit_test.go`, `web/tests/useTicketFieldsOpen.test.js`.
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
- Visible changes the user approved, and no others: the new order; the dim placeholders (an empty Priority reads "No priority" with no mark, where it read a bold "None"); no Add chip; the "(A)", "(P)" and "(L)" tooltip keys; the row wraps in order at narrow widths.
- Clearing points, exactly: domain `Edit.ClearPoints bool` removes the `points:` key; `ClearPoints` with `Points` is refused as a validation error "give points or clear them, not both"; HTTP `"points": null` clears and an absent `points` keeps; MCP `clear_points` (jsonschema "remove the story points"); CLI `--points ""` clears, help "story points, or empty to clear", a value that is not a whole number refused as a validation error "points must be a whole number"; the drawer sends `{ points: null }` with the toast "<CODE> has no points".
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

- [ ] **Step 1: Rewrite the tests.** In `web/tests/useTicketFieldsOpen.test.js`:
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

- [ ] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useTicketFieldsOpen.test.js`. Expect the three new tests and the empty-labels test to fail on their assertions (today `chips` is empty for an unset ticket, `menus.add` exists, and `openField('labels')` with no Add chip opens from `null`). Record the first failing assertion as `Failure seen`.
- [ ] **Step 3: Implement** in `web/src/composables/useTicketFields.js`:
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
- [ ] **Step 4: Run them, watch them pass:** the same command passes, then `npx vitest run` passes in full. `TicketMeta.vue` still references `add` and `menus.add` until Task 2, so run `npm run lint` and `npm run build` after Task 2.
- [ ] **Step 5: Commit:** `git add web/src/composables/useTicketFields.js web/tests/useTicketFieldsOpen.test.js && git commit -m "feat(web): give the drawer's points, due date and labels chips whether set or empty"`.

### Task 2: The fields row in a fixed order with placeholders

**Kind:** peripheral (template and style)
**Breaking cases:** a ticket with no priority (a hand-written file without `priority:`) must show a dim "No priority" with no mark (empty input, targets the `PriorityMark` and the bold "None"); setting then clearing a due date on the same ticket must leave every chip in place (a sequence of edits, targets chips appearing and disappearing)

**Files:**
- Modify: `web/src/components/ticket/TicketMeta.vue`

**Interfaces:**
- Consumes: `chips: Array<{ field: 'points' | 'due' | 'labels', text: string, label: string, empty: boolean, color?: 'error' | 'default' }>`; `menus: { type, priority, assignee }`; `FieldChip` props `field`, `variant`, `label`, `items`, `readOnly`, `expanded`, `color`, `shortcut` and events `pick`, `step`, `open`.

- [ ] **Step 1: Reorder the row.** Inside `Flex.ticket-meta-fields`, in this order:
  1. The Assignee `FieldChip`, as today plus `shortcut="A"`; its empty text uses `class="ticket-meta-placeholder"`.
  2. The Priority `FieldChip`, plus `shortcut="P"`. The prepend is `<PriorityMark v-if="ticket.priority" :level="prio" />`. Its content is `<strong class="ticket-meta-priority">{{ ticket.priority }}</strong>` when `ticket.priority` is set, else `<Block tag="span" class="ticket-meta-placeholder">No priority</Block>`.
  3. The `v-for="c in chips"` `FieldChip`, keeping `:key`, `:color`, `variant="ghost"`, `:field`, `:label`, `:expanded`, `:read-only` and `@open="togglePop(c.field)"`, adding `:shortcut="c.field === 'labels' ? 'L' : null"`, and dropping `:items`, `@pick` and `@step` (no popover chip has a menu). The `IconCalendar` prepend stays on `due`. Content: `LabelChip`s when `c.field === 'labels' && !c.empty`; `<Block tag="span" class="ticket-meta-placeholder">{{ c.text }}</Block>` when `c.empty`; else `{{ c.text }}`.
  4. The Type `FieldChip`, unchanged, moved from first to last.
- [ ] **Step 2: Remove the Add chip** (the dashed `FieldChip field="add"`), the `IconPlus` import and `add` from the destructured `useTicketFields` result.
- [ ] **Step 3: Styles and comment.** Rename `.ticket-meta-unassigned` to `.ticket-meta-placeholder` (`color: var(--text-dim)`). The header comment reads: "The ticket's fields as one wrapping row of chips under the title, in a fixed order whether set or empty, then a quiet line of who opened it and when."
- [ ] **Step 4: Check:** `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build` all pass. `grep -n "ticket-meta-unassigned\|IconPlus\|menus.add" src/components/ticket/TicketMeta.vue` prints nothing.
- [ ] **Step 5: Commit:** `git add web/src/components/ticket/TicketMeta.vue && git commit -m "feat(web): show the drawer's fields in a fixed order with placeholders and no Add menu"`.

Covered by: User Testing Guide steps 2 to 9.

### Testing

- [ ] **Unit** · `web/tests/useTicketFieldsOpen.test.js`: empty ticket gives three placeholder chips; set ticket gives `5 points`, `Due Jan 27` and `Labels: ui, drawer`; no `menus.add` and no `add`; L opens labels from the empty Labels chip.
- [x] **Feature** · N/A: the web board has no component-mount tests for the drawer; the running board is checked under Manual.
- [ ] **Verification** · Spec VP-1 and VP-2: tick only after each Verified when holds (use the `verification` skill).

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

- [ ] **Step 1: Tests first.** Mirror each file's existing edit tests:
  - domain: an `Edit{ClearPoints: true}` on a ticket with `points: 3` leaves the file with no `points:` line and `Get` returns `Points == nil`; `Edit{Points: &five, ClearPoints: true}` returns a `fail.Validation` error with the message "give points or clear them, not both" and leaves the file unchanged.
  - HTTP: `PATCH /api/v1/tickets/{code}` with `{"points":null}` answers 200 with no `points` in the ticket; with `{"title":"Renamed"}` the ticket keeps its points; with `{"points":"x"}` answers 400.
  - MCP: the edit tool with `clear_points: true` clears the points.
  - CLI: `edit CODE --points ""` clears; `edit CODE --points 8` sets 8; `edit CODE --points abc` fails with "points must be a whole number".
- [ ] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette && go test ./internal/domain/ ./internal/httpserver/ ./internal/mcpserver/ ./internal/cli/`. Each new test fails on its assertion (a compile error for a missing field does not count: add the field first, unused, then run). Record the first as `Failure seen`.
- [ ] **Step 3: Implement.**
  - `internal/domain/update.go`: `ClearPoints bool` on `Edit`, documented "ClearPoints removes the points; it cannot be given with Points."; the check joins the others before the write; the write is `if e.ClearPoints { d.Delete("points") }` next to the `SetInt`. Update the `Edit` comment so it states that points are cleared with `ClearPoints`.
  - `internal/httpserver/writes.go`: a small type for `editRequest.Points` with `UnmarshalJSON` that sets a `present` flag, and on `null` leaves the value nil; the handler passes `Points` when a number came and `ClearPoints` when `null` came. `createRequest` is unchanged.
  - `internal/mcpserver/tools.go`: `ClearPoints` on the edit input, passed to `domain.Edit`.
  - `internal/cli/edit.go`: `--points` becomes a string flag with the help "story points, or empty to clear"; when changed, "" sets `e.ClearPoints`, a whole number sets `e.Points`, anything else returns `fail.New(fail.Validation, "points must be a whole number", "")`. Negative numbers still reach `checkPoints`.
- [ ] **Step 4: Run them, watch them pass:** the same command, then `gofmt -l .` prints nothing, `go vet ./...` and `go test ./...` pass.
- [ ] **Step 5: Commit:** `git commit -m "feat: clear a ticket's points from the CLI, MCP and the API"`.

### Task 4: Clear points from the drawer

**Kind:** core (what the drawer writes)
**Breaking cases:** an empty field saved on a ticket with no points must send nothing and put the draft back (an already-empty field, targets a needless write); a field holding only spaces must count as empty (input away from convenient values)

**Files:**
- Modify: `web/src/composables/useTicketFields.js` (`savePoints`)
- Test: `web/tests/useTicketFieldsOpen.test.js`

**Interfaces:**
- Consumes: `writes.setFields(code: string, fields: object, toast: string) -> void`; `draft.value.points: string`; `closePop(refocusChip: boolean) -> void`.

- [ ] **Step 1: Tests first**, in a new `describe('saving the points')` with the file's `beforeEach` and `afterEach`: with `setup({ points: 3 }, writes)`, open the points popover (`fields.togglePop('points')`), set `fields.draft.value.points = '  '`, call `fields.savePoints()`, and expect `writes.setFields` to have been called with `('DEV-0010', { points: null }, 'DEV-0010 has no points')` and `fields.pop.value` to be `null`; with `setup({}, writes)` and the same steps, expect `setFields` not to have been called.
- [ ] **Step 2: Run them, watch the first fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useTicketFieldsOpen.test.js`; record `Failure seen`.
- [ ] **Step 3: Implement:** in `savePoints`, when the trimmed text is empty and the input reports no `badInput`: if the ticket has points, send ``writes.setFields(t.code, { points: null }, `${t.code} has no points`)`` and `closePop(true)`; otherwise keep today's reset and select. Update the function's comment to say an empty field clears the points.
- [ ] **Step 4: Run them, watch them pass**, then `npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [ ] **Step 5: Commit:** `git commit -m "feat(web): clear a ticket's points from the drawer"`.

### Testing

- [ ] **Unit** · Go: the domain clear and refusal, HTTP null against absent, MCP `clear_points`, CLI `--points ""` and `abc`; web: `savePoints` with an empty field.
- [x] **Feature** · N/A: the HTTP tests above run the real handler and store; the drawer is checked in the User Testing Guide.
- [ ] **Verification** · Spec VP-3: tick only after its Verified when holds.

##### Manual *(covers VP-3)*
1. `cd /storage/development/lioneil/diskette && gofmt -l . && go vet ./... && go test ./... && cd web && npx vitest run`: all pass.
2. On the scratch board in `/tmp/diskette-board` (set up in the User Testing Guide's Setup), run `/tmp/diskette edit DEV-0063 --points ""`, then `grep -c '^points:' "$(/tmp/diskette find DEV-0063 | cut -f2)"` prints 0. Put it back with `/tmp/diskette edit DEV-0063 --points 5`.

## User Testing Guide

### Setup
1. Build the board and the CLI from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Copy the repository to a scratch folder, fill every field on DEV-0063, and take the priority off DEV-0005: `rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --assignee lioneil --priority High --points 5 --due 2026-11-03 --label ui --label drawer && sed -i '/^priority:/d' "$(/tmp/diskette find DEV-0005 | cut -f2)"`.
3. Serve it in the foreground: `/tmp/diskette serve --port 7791`, then open http://127.0.0.1:7791/board/DEV-0063.

### Walkthrough *(covers VP-2, VP-3)*
1. DEV-0063's fields row reads, left to right: lioneil (avatar), High (priority mark, bold), 5 points, Due Nov 3 (calendar glyph, red because it is overdue), the ui and drawer label chips, Feature (type glyph). No dashed Add chip.
2. Open http://127.0.0.1:7791/board/DEV-0005: the row reads "Unassigned" (empty avatar), "No priority" (no mark), "No points", "No due date" (calendar glyph), "No labels", Feature. Every placeholder is in the dim text color, and the chips are in the same places as on DEV-0063.
3. Hover each chip on DEV-0005: the tooltips read "Assignee: Unassigned (A)", "Priority: None (P)", "Points: none", "Due: none", "Labels: none (L)", "Type: Feature".
4. Click "No points", type 8, press Enter: the toast confirms, the chip reads "8 points", and no chip appears, disappears or changes place in the order. Click it again, clear the field, press Enter: the toast reads "DEV-0005 has no points" and the chip reads "No points" again.
5. Click "No due date", pick 2026-11-27, press Enter: the chip reads "Due Nov 27" in the normal text color. Click it and press "Clear date": it reads "No due date" again, in the same place.
6. Press `L`: the labels popover opens under the "No labels" chip. Add the label `qa`, press Escape: the chip shows the `qa` label chip and focus is back on it. Press `L` again, remove `qa`, press Escape: "No labels" again.
7. Press `P`: the Priority menu opens; pick Low. The chip shows the Low mark and a bold "Low". Press `A` and click lioneil (the menu opens on the checked "Unassigned"): the avatar and "lioneil" show.
8. Press Tab from the title until the Assignee chip is focused; the next Tabs go Priority, Points, Due date, Labels, Type, in that order, each with the focus ring.
9. Narrow the window to about 390 px: the row wraps onto two lines in the same order, and the page does not scroll sideways.
10. In a terminal in `/tmp/diskette-board`, run `/tmp/diskette edit DEV-0063 --points ""`: within a second, DEV-0063's Points chip reads "No points" on the open board without a reload. Run `/tmp/diskette edit DEV-0063 --points 5` to put it back.
11. Switch to the dark theme in Settings and repeat steps 1 and 2: the placeholders are dim and readable.
12. Read-only, on a second device such as a phone: stop the server, start it with `/tmp/diskette serve --port 7791 --host <this machine's LAN address>` (find it with `hostname -I`), and open `http://<LAN address>:7791/board/DEV-0005` on the other device: the same six fields in the same order, as plain text, with the placeholders, and none opens a menu or a popover.

### Cleanup
1. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.
