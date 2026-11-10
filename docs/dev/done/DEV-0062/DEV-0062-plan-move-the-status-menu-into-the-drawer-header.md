# Move the status menu into the drawer header

**Code:** DEV-0062 · **Type:** feature · **Spec:** [DEV-0062-spec-move-the-status-menu-into-the-drawer-header.md](DEV-0062-spec-move-the-status-menu-into-the-drawer-header.md) · **Ticket:** [DEV-0062-ticket-move-the-status-menu-into-the-drawer-header.md](DEV-0062-ticket-move-the-status-menu-into-the-drawer-header.md)

The ticket drawer's status moves from the Column chip in the fields to a menu button in the drawer header, before the "Read the spec" button. The save logic shared by the fields and the new button moves into `useFieldSave.js`, and `FieldChip.vue` gains a `shortcut` prop for the key in its tooltip.

## Code grounding

- Create: `web/src/composables/useFieldSave.js`: `pick`, `step` and `flushStep`, moved from `useTicketFields.js`.
- Modify: `web/src/composables/useTicketFields.js`: `SAID` (line 213), `pick` (221), the step queue `flush`, `flushStep`, `step` (234 to 261), the re-preview watch and the `pagehide` send (263 to 276) leave for `useFieldSave`; `column` leaves `menus` (line 144) and `names` (line 179); `STEP_WAIT` (line 32) moves.
- Modify: `web/src/components/ticket/FieldChip.vue`: a `shortcut` prop on the two button forms.
- Create: `web/src/components/ticket/TicketStatus.vue`: the header's status menu button.
- Modify: `web/src/components/ticket/ItemDetail.vue`: `<TicketStatus>` in `DrawerHeader` between the `.item-detail-code` `Flex` (line 133) and the spec `Button` (line 144); a `status` template ref passed to `useDrawerShortcuts`.
- Modify: `web/src/composables/useDrawerShortcuts.js`: a `status` dependency; the `move` action (line 77) calls `status.value?.open()`.
- Modify: `web/src/components/ticket/TicketMeta.vue`: the `FieldChip field="column"` (line 106) goes, with the `StatusDot` import and `columnDot`, `columnTitle` from `useBoard`.
- Test: `web/tests/useTicketFieldsStep.test.js` becomes `web/tests/useFieldSave.test.js`; `web/tests/useDrawerShortcuts.test.js`; new `web/tests/FieldChip.test.js`; new `web/tests/TicketStatus.test.js`.

## Confidence

- `useFieldSave` mirrors how `useTicketFields.js` already holds the queue; it is a move with the same code, so the step tests are the safety net. Rejected: lifting `useTicketFields` into `ItemDetail.vue` (the drawer shell would hold `TicketMeta`'s DOM refs) and teleporting the chip (focus return and `openField` query `TicketMeta`'s root).
- The column items reuse `laneItems(columns, current)` in `web/src/composables/useFieldMenus.js:52`, which filters hidden columns and carries each column's `dot`. The current `menus.column` builds the same list by hand.
- Component tests mount with `createApp` into a `happy-dom` host, as `web/tests/Toolbar.test.js` does; `canWrite` comes from `useMeta().meta.value.can_write`.
- Untested while planning: no code here was run.

## Global Constraints

- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code.
- Class names are whole words prefixed with the component name (`.ticket-status-title` in `TicketStatus.vue`); no `dk-` class; layout through `Flex`, `Block` and the other `containers/`.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`.
- Never add a class, a lint suppression or a rule exception only to make lint pass.
- Before adding `TicketStatus.vue`, search `web/src` for the class `ticket-status`; `local/no-shared-class` fails when a class of that name already exists elsewhere.
- JSDoc: a comment on each `defineProps` key, a call-signature `@type` on `defineEmits`, `@param` and `@returns` on composables.
- The only visible changes: the status button in the header, the Column chip gone from the fields, and the tooltip "Status: In progress (M)". Any other visible difference is a regression.
- Comments, commit messages and test names describe the code; no ticket codes, phases, tasks or AC numbers in them.
- No servers left running: run any server in the foreground and stop it before finishing.
- Commit subjects are Conventional Commits, subject only, with no trailers and no attribution of any kind.
- Commands run from `web/`: `npm test`, `npm run lint`, `npm run build`.

## Phase 1: The status in the drawer header

### Task 1: Move the field save logic into `useFieldSave`

**Kind:** core (the save queue decides when and what the board writes)
**Breaking cases:** two Down presses on a closed column menu then 600 ms of quiet must call `writes.move` once with the second column (reused state, targets a queue that saves each press); a step on one ticket followed by a switch to another ticket must save the step on the first ticket's code (sequence of edits, targets a queue that reads the current ticket at flush time)

**Files:**
- Create: `web/src/composables/useFieldSave.js`
- Modify: `web/src/composables/useTicketFields.js`
- Test: rename `web/tests/useTicketFieldsStep.test.js` to `web/tests/useFieldSave.test.js` with `git mv`

**Interfaces:**
- Consumes: `writes.move(code: string, column: string, index: number | null, keepalive?: boolean)`, `writes.setFields(code: string, fields: object, said: string, keepalive?: boolean)`, `writes.preview(code: string, fields: object)` from `useTicketWrites.js`.
- Produces: `useFieldSave(ticket: () => Detail, writes: ReturnType<typeof useTicketWrites>) => { pick: (field: string, key: string) => void, step: (field: string, key: string) => void, flushStep: () => void }`

- [x] **Step 1:** `git mv web/tests/useTicketFieldsStep.test.js web/tests/useFieldSave.test.js`. In it, `setup` builds `scope.run(() => useFieldSave(() => open.value, useTicketWrites(open)))` in place of `useTicketFields(…, els)`, and drops the `useSprints` mock and `els` if nothing else needs them. Add two tests: `it('saves a column picked from the menu as a move')` asserts `pick('column', 'done')` calls the move API once with `done`; `it('saves a stepped column once the keys are still')` steps `column` twice, advances fake timers by 600 ms, and asserts one move with the second column. Mock the move API the way the file mocks `editTicket` (`vi.mock('@/api/tickets.js', …)`, adding the move function `useTicketWrites.js` calls).
- [x] **Step 2:** `cd web && npx vitest run tests/useFieldSave.test.js` → FAIL on the missing module `@/composables/useFieldSave.js`. Then create `useFieldSave.js` exporting a stub that returns `{ pick() {}, step() {}, flushStep() {} }`, run again, and record the first assertion failure as `Failure seen: <test>: <assertion line>` in this step.
- [x] **Step 3:** Move into `useFieldSave.js`, unchanged: `STEP_WAIT`, `VOWELS` and `article`, `SAID`, the save half of `pick` (the `key !== (t[field] || '')` check, `writes.move` for `column`, `writes.setFields` with `SAID[field]` otherwise), `queued`, `timer`, `flush`, `flushStep`, `step`, the `watch(ticket, …)` re-preview, `sendStep` with its `pagehide` listener and the `onScopeDispose` cleanup. `useTicketFields` calls `useFieldSave(ticket, writes)`; its own `pick` keeps the `OPEN` branch (`openTicket(t.parent)`), then calls `save.pick(field, key)` and `refocus(field)`; it returns `step` and `flushStep` from `useFieldSave`. Remove `column` from `menus` and `names` in `useTicketFields` and from their JSDoc return type. Remove imports this orphans (`columnTitle`, `columnDot` from `useBoard` if unused, `onScopeDispose` if unused).
- [x] **Step 4:** `cd web && npx vitest run tests/useFieldSave.test.js tests/useTicketFieldsOpen.test.js` → PASS.
- [x] **Step 5:** `git add -A web && git commit -m "refactor(web): share the field save queue through useFieldSave"`

### Task 2: Put the shortcut in a field chip's tooltip

**Kind:** peripheral (an attribute on a control)
**Breaking cases:** a read-only chip given a shortcut must show neither the key in its title nor `aria-keyshortcuts` (targets a prop applied to every form); a shortcut with a modifier, `Shift+E`, must appear as `(Shift+E)` (non-trivial input, targets string building that assumes one letter)

**Files:**
- Modify: `web/src/components/ticket/FieldChip.vue`
- Test: create `web/tests/FieldChip.test.js`

**Interfaces:**
- Produces: `FieldChip` prop `shortcut: { type: String, default: null }` with the JSDoc `/** The key that opens the chip's menu or popover, shown in its tooltip and as aria-keyshortcuts. */`

- [x] **Step 1:** Write `web/tests/FieldChip.test.js` with `// @vitest-environment happy-dom`, mounting as `web/tests/Toolbar.test.js` does (`createApp({ render: () => h(FieldChip, props, slots) })` into a host `div`). Tests: `it('adds the shortcut to the tooltip of a menu chip')` with `{ field: 'column', label: 'Status: In progress', items: [{ key: 'todo', label: 'To do' }], shortcut: 'M' }` asserts the button's `title` is `Status: In progress (M)`, `aria-keyshortcuts` is `M` and `aria-label` is `Status: In progress`; `it('adds a modifier shortcut as written')` with `shortcut: 'Shift+E'` asserts the title ends `(Shift+E)`; `it('keeps the tooltip without a shortcut')` asserts the title equals the label and there is no `aria-keyshortcuts`; `it('shows no shortcut on a read-only chip')` with `readOnly: true, shortcut: 'M'` asserts the root's `title` is the bare label and no element has `aria-keyshortcuts`.
- [x] **Step 2:** `cd web && npx vitest run tests/FieldChip.test.js` → the shortcut tests FAIL (title is the bare label). Record `Failure seen:`.
- [x] **Step 3:** In `FieldChip.vue` add the prop, a computed `tip` that is `` `${props.label} (${props.shortcut})` `` when `shortcut` is set and `props.label` otherwise, and bind `:title="tip"` and `:aria-keyshortcuts="shortcut || undefined"` on the menu trigger `Button` and the popover `Button`. The read-only `Flex` and the link `Button` keep `:title="label"`.
- [x] **Step 4:** Same command → PASS.
- [x] **Step 5:** `git add -A web && git commit -m "feat(web): show a field chip's shortcut in its tooltip"`

### Task 3: Show the status as a menu in the drawer header

**Kind:** peripheral (wiring and markup over the shared save logic)
**Breaking cases:** a ticket whose column title is longer than 12 characters, "Waiting on review", at 390 px must end in an ellipsis without wrapping the header (long input, targets a missing cut); `M` pressed twice must open the menu once, the second press ignored while the menu is open, without moving the ticket (sequence of edits, targets an `open()` that re-opens)

**Files:**
- Create: `web/src/components/ticket/TicketStatus.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue`, `web/src/composables/useDrawerShortcuts.js`, `web/src/components/ticket/TicketMeta.vue`
- Test: create `web/tests/TicketStatus.test.js`; modify `web/tests/useDrawerShortcuts.test.js`

**Interfaces:**
- Consumes: `useFieldSave(ticket, writes) => { pick, step, flushStep }`; `useFieldMenus().laneItems(columns: Column[], current: string) => MenuItem[]`; `useBoard() => { columnTitle(name: string): string, columnDot(name: string): string }`; `useMeta() => { meta: Ref<Meta | null>, canWrite: ComputedRef<boolean> }`; `FieldChip` props `field`, `label`, `items`, `readOnly`, `variant`, `shortcut`, events `pick`, `step`, slot `prepend`.
- Produces: `TicketStatus.vue` with props `ticket` (Detail, required, JSDoc `/** The ticket whose status is shown. */`) and `writes` (nullable, JSDoc `/** The ticket's write actions; without them the status is read-only. */`), exposing `open(): void`. `useDrawerShortcuts({ …, status })` where `status: Ref<{ open: () => void } | null>`.

- [x] **Step 1:** In `TicketStatus.vue`, render the approved shape:

    ```
    root: FieldChip field="column" variant="ghost" shortcut="M"
            :label="`Status: ${columnTitle(ticket.column)}`"
            :items="canWrite ? laneItems(meta?.columns ?? [], ticket.column) : null"
            :read-only="!canWrite"
            @pick="pick('column', $event)" @step="step('column', $event)" @focusout="flushStep"
      #prepend: StatusDot :color="columnDot(ticket.column)"
      default: Block tag="span" class="ticket-status-title" {{ columnTitle(ticket.column) }}
    ```

  `open()` finds the chip's button (a template ref on `FieldChip` and its `$el`, or the element with `data-f="column"` inside it) and calls `click()`, as `openField` in `useTicketFields.js` does. `.ticket-status-title` is `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` and, under `@media (max-width: 760px)`, `max-width: 12ch`. A file comment above `defineProps` says what the component is, in the style of `TicketMeta.vue`'s.
- [x] **Step 2:** In `ItemDetail.vue`, add `const status = useTemplateRef('status');`, pass `status` to `useDrawerShortcuts`, and put `<TicketStatus v-if="shown" ref="status" :ticket="shown" :writes="writes" />` after the `.item-detail-code` `Flex` and before the spec `Button`. In `useDrawerShortcuts.js`, add `status` to the parameter object and its JSDoc (`@param {import('vue').Ref<{ open: () => void } | null>} drawer.status - The status menu in the header.`), and make `move` call `status.value?.open()`.
- [x] **Step 3:** In `TicketMeta.vue`, remove the `FieldChip field="column"` block, the `StatusDot` import, and `columnDot`, `columnTitle` from the `useBoard()` destructure (and the `useBoard` import if nothing else uses it).
- [x] **Step 4:** Tests. In `useDrawerShortcuts.test.js`, add `status: ref({ open: vi.fn() })` to the deps, and change the test that expects `openField` calls `[['column'], ['assignee'], ['priority'], ['labels']]` to expect `[['assignee'], ['priority'], ['labels']]` and `status.value.open` called once by `m`. Create `web/tests/TicketStatus.test.js` (happy-dom, mounted as in `Toolbar.test.js`, with `useMeta().meta.value` set to `{ can_write: …, columns: [{ name: 'todo' }, { name: 'waiting-on-review' }] }` and `useSprints` mocked if anything imports it): `it('names the button with the column and its key')` asserts `aria-label` `Status: Waiting on review`, `title` `Status: Waiting on review (M)` and `aria-haspopup` `menu` for a writable board; `it('shows plain text to a viewer')` with `can_write: false` asserts no `button` element and the text `Waiting on review`.
- [x] **Step 5:** `cd web && npx vitest run tests/useDrawerShortcuts.test.js tests/TicketStatus.test.js` → PASS. Break `move` back to `fields.value?.openField('column')`, run `tests/useDrawerShortcuts.test.js`, confirm it FAILS, restore it.
- [x] **Step 6:** `git add -A web && git commit -m "feat(web): move the status menu into the drawer header"`

### Testing

- [x] **Unit** · `web/tests/useFieldSave.test.js`: a column pick saves as one move; two stepped columns save one move after 600 ms; the moved priority step cases still pass. `web/tests/FieldChip.test.js`: the shortcut tooltip, `aria-keyshortcuts`, the modifier form, none on read-only. `web/tests/useDrawerShortcuts.test.js`: `m` opens the status. `web/tests/TicketStatus.test.js`: name, title and popup for a writer; plain text for a viewer.
- [x] **Feature** · Full suite and checks from `web/`: `npm test`, `npm run lint`, `npm run build`, each exit 0.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5: tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-4)*

1. Build the binary with the new web board: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette-0062 ./cmd/diskette`.
2. Make a scratch project: `rm -rf /tmp/claude-1000/dk0062 && mkdir -p /tmp/claude-1000/dk0062 && cd /tmp/claude-1000/dk0062 && git init -q && /tmp/diskette-0062 init --key ABC`.
3. In `.diskette/config.yml` of the scratch project, add `waiting-on-review` to `workflow.columns` after `review`.
4. `/tmp/diskette-0062 new "Spec ticket" --column todo`, `/tmp/diskette-0062 doc ABC-0001 spec`, `/tmp/diskette-0062 new "Plain ticket" --column waiting-on-review`, then `git add -A && git commit -qm init`.
5. Serve in the foreground: `/tmp/diskette-0062 serve --port 7762`.
6. Open http://127.0.0.1:7762/board/ABC-0001 at 1440 px wide. Expect the header to read the type glyph, `ABC-0001` with its copy button, the status "Todo" with its dot, the spec button, the more actions button, and close; expect no Column chip in the fields.
7. Click the status, pick "In progress". Expect the button to read "In progress" and the card to move lanes; `git -C /tmp/claude-1000/dk0062 status --short` shows the ticket under `in-progress`.
8. Open http://127.0.0.1:7762/board/ABC-0002. Expect the status before the more actions button (no spec button).
9. Press `M`. Expect the status menu open; press Escape and expect focus on the status button.
10. Open http://127.0.0.1:7762/board/ABC-0001 (now in In progress), click the status and press Escape so the focus is on the closed status button, press Down twice quickly, wait one second. Expect the button to read "Waiting on review", one toast "Moved ABC-0001 to waiting-on-review" and one move: the network panel shows one `POST /api/v1/tickets/ABC-0001/move`, `git -C /tmp/claude-1000/dk0062 log --oneline` is unchanged and `git status --short` shows the ticket under `waiting-on-review`. (On ABC-0002 Down twice reaches only Done, the last visible column, so it shows one step.)
11. Open http://127.0.0.1:7762/board/ABC-0002 and inspect the status button: `aria-label="Status: Waiting on review"`, `title` ending `(M)`, `aria-keyshortcuts="M"`, `aria-haspopup="menu"`, `aria-expanded="false"`.
12. Resize to 390 px and open http://127.0.0.1:7762/board/ABC-0002. Expect the header on one line, the title cut with an ellipsis, and `document.documentElement.scrollWidth === window.innerWidth` true in the console.
13. Cleanup: stop the server with Ctrl+C, `rm -rf /tmp/claude-1000/dk0062`.

## User Testing Guide

*Rehearsed 2026-11-10: driven once, 4 steps corrected and re-driven.*
*Needs you: Walkthrough step 3 (a second device for the read-only view).*

### Setup

1. The agent builds the binary to `/tmp/diskette-0062` and makes the scratch project in `/tmp/claude-1000/dk0062` with two tickets: `ABC-0001` "Spec ticket" in To do with a spec, and `ABC-0002` "Plain ticket" in a column named `waiting-on-review` (title "Waiting on review"), committed.
2. Serve it in a terminal you keep open: `cd /tmp/claude-1000/dk0062 && /tmp/diskette-0062 serve --port 7762 --host 0.0.0.0` (other devices can read the board but not change it). Stop it with Ctrl+C when done.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. US-1: open http://127.0.0.1:7762/board/ABC-0001. The header shows the status "Todo" with its dot between the ticket code and the spec button. The fields under the title start with Type and Priority and have no Column chip.
2. US-2: click the status and pick "In progress". The button reads "In progress" and the ticket's card moves to the In progress lane.
3. US-4 (needs you): on a phone or another computer on the same network, open the LAN address `serve` printed, then `/board/ABC-0001`. The status shows "In progress" with its dot as plain text, and clicking it opens nothing.
4. US-3: back on this machine, open http://127.0.0.1:7762/board/ABC-0002, press `M`. The status menu opens; Escape closes it and the focus ring is on the status. Then open http://127.0.0.1:7762/board/ABC-0001 (In progress), click the status, press Escape, and press Down twice on the closed status: it steps two columns to "Waiting on review", and one toast says "Moved ABC-0001 to waiting-on-review".
5. Hover the status: the tooltip reads "Status: Waiting on review (M)".
6. Priority still saves: on ABC-0002, press `P` and pick High. The toast reads "ABC-0002 priority set to High".
7. US-5: narrow the window to 390 px and open http://127.0.0.1:7762/board/ABC-0002 with the ticket in Waiting on review. The header is one line, the status reads "Waiting on r…" or similar with an ellipsis, and the page does not scroll sideways.
8. US-6: in another terminal, `cd /tmp/claude-1000/dk0062 && /tmp/diskette-0062 move ABC-0001 review`. With ABC-0001 open in the drawer, the status changes from "Waiting on review" to "Review" without a reload.

### Cleanup

1. Stop the server with Ctrl+C.
2. `rm -rf /tmp/claude-1000/dk0062`
