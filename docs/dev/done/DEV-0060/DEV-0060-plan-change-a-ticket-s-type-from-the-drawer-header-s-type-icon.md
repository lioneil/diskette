# Change a ticket's type from the drawer header's type icon

**Goal:** the type glyph in the drawer header's code crumb opens a menu that changes the ticket's type, `T` opens it, and the Type row leaves the fields card.

**Architecture:** `useTicketBreadcrumbs.js` gains the type's name, menu, pick, step and open; `TicketBreadcrumbs.vue` wraps the code crumb's glyph in a `DropMenu` whose trigger is an x-small icon `Button`; the drawer's shortcut table and `useDrawerShortcuts.js` add `T`; `TicketMeta.vue` and `useTicketFields.js` drop the Type row.

**Tech stack:** Vue 3, Vitest with happy-dom, the board's Gesso components.

## Global constraints

- Approved visible changes (2026-11-10, the mockup under DEV-0060's `progress/mockup/`): the glyph in the code crumb is an icon button with the ghost hover and focus ring that opens the type menu; the Type row is gone from the fields card. The glyph moves 3 px right, the x-small icon button's 1 px border and 2 px padding, and the code text about 6 px. Any other visible difference is a regression.
- Exact strings: accessible name `Type: Feature` (the current type, capitalised), tooltip `Type: Feature (T)`, menu name `Type`, shortcut row `Change the type` with keys `['T']`, toast `DEV-0076 is now a task` (from `SAID.type` in `useFieldSave.js`, unchanged).
- The arrows on the closed, focused glyph step the type and Alt+Down, Enter and Space open the menu, as on the Priority chip; the type `DropMenu` gets no `openOnArrow`.
- Lessons from `CLAUDE.md`, in every brief:
  - A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
  - When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it.
  - Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
  - Before adding a component, search for its kebab-case name as an existing class: `local/no-shared-class` gives a same-named class to the new component and fails every other user of it.
  - A claim that the code "already does X", in a spec, shape or brief, cites the file and the function that does it.
  - A brief lists every visible change the user approved; any other visible difference is a regression to fix.
  - A UI brief lists the states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px.
  - A claim about a library's behaviour is proven by running it with the version the repo pins.
  - Servers run in the foreground and are stopped before the agent finishes; none is left running.
  - When work changes any string on a surface, reread every string on it and run the prose pass on all of them. The drawer header's strings: `Ticket location`, `Epic: …`, `Sprint: …`, `No epic`, `No sprint`, `Type: …`, `Copy code`, `Copy the ticket code`.
- Coding standards: `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/`.
- Commits: Conventional Commits subject only, no trailer and no attribution of any kind, and no ticket code, plan or AC wording in source, tests or commit messages.

## Code grounding

- Modify: `web/src/composables/useTicketBreadcrumbs.js`, `useTicketBreadcrumbs`: adds `type`, `menus.type`, the `type` branch of `pick`, `step`, `flushStep`, and `open('type')`.
  - Reuse: `typeItems` from `web/src/composables/useFieldMenus.js` (the Type chip's items today, `menus.type` in `useTicketFields.js`); `cap` from `web/src/composables/useFormat.js`, as `names.type` in `useTicketFields.js` builds `Type: Feature`; `save.pick`, `save.step` and `save.flushStep` from the `useFieldSave(ticket, writes)` the composable already holds.
  - Events and docs: the JSDoc `@param` for `chips` gains `type`, and `@returns` gains `type`, `menus.type`, `step` and `flushStep`, with the description updated.
  - Composable state: none new; `useFieldSave` owns the step timer and its `onScopeDispose`.
  - Shared defaults: `pick(crumb, key)` widens `crumb` to `'epic' | 'sprint' | 'type'`; `open(crumb)` likewise. Callers: `TicketBreadcrumbs.vue` and `useDrawerShortcuts.js`.
  - Tests: extends `web/tests/useTicketBreadcrumbs.test.js`; core.
  - Layers: web only. The server already saves `type` through `PATCH` in `writes.setFields` (`useTicketWrites.js`), the CLI has `diskette edit --type`, and MCP's `ticket_update` takes `type` (`updateInput` in `internal/mcpserver/tools.go`).
- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue`: the code crumb's `TypeGlyph` becomes the type menu for a writer and a named plain glyph for a viewer; `focusout` on the `nav` flushes a step.
  - Props: none added. `DropMenu` takes `items`, `role`, `keepOpen`, `name`, as `FieldChip.vue`'s menu branch passes them; `itemTitle` and `itemValue` keep `DropMenu`'s defaults (`label`, `key`), which `typeItems` uses.
  - Reuse: `DropMenu`'s `#trigger` slot (`{ open, toggle, keys }`), as `TicketMenu.vue` uses it, and `FieldChip.vue`'s menu-branch trigger attributes (`aria-haspopup`, `aria-expanded`, `aria-keyshortcuts`, `aria-label`, `title`, `@keydown="keys"`) and its `#type` slot for the items' glyphs. `useFieldChip(trigger)` from `web/src/composables/useFieldChip.js` gives `open()` and `element` for the button. Rejected: a `FieldChip` with only a `#prepend`, which pads 5 px and 8 px around the glyph where the mockup draws an icon button.
  - Tier and composition: molecule; `DropMenu`, `Button` (`icon`, `size="x-small"`, as `CopyButton.vue` sizes it) and `TypeGlyph`. No native element.
  - Classes: none added. The existing `ticket-breadcrumbs-code` crumb keeps its class.
  - Icons: `TypeGlyph`'s existing icons.
  - Tests: extends `web/tests/TicketBreadcrumbs.test.js`; peripheral (markup and wiring), with the User Testing Guide driving it.
- Create (Phase 2): `web/src/components/ticket/TicketTypeMenu.vue`: the type glyph as the type menu's icon button when it has items, and a plain named glyph without them. The code crumb's type markup moves here from `TicketBreadcrumbs.vue` unchanged.
  - Props: `...makeItemsProps({ items, itemTitle, itemValue })` with the overrides `FieldChip.vue` passes (`items` a `MenuItem[] | null`, not required, default `null`; `itemTitle` default `label`; `itemValue` default `key`), passed through to `DropMenu` as `FieldChip.vue` does. Its own: `ticketType` (String, required, `TypeGlyph`'s prop name), `label` (String, required, as `FieldChip.vue`'s `label`), `shortcut` (String, default `null`, as `FieldChip.vue`'s `shortcut`).
  - Reuse: `FieldChip.vue`'s menu branch: `DropMenu` with its `#trigger` and `#type` slots, `@pick` and `@step` passed on as events, the trigger's `aria-*` and `title` attributes, and `useFieldChip(trigger)` exposed as `{ open, element }`. Rejected: `FieldChip` itself, which pads 5 px and 8 px around the glyph where the mockup draws an icon button.
  - Tier and composition: molecule in `components/ticket/`, beside `TypeGlyph.vue`; made of `DropMenu`, `Button` (`icon`, `size="x-small"`) and `TypeGlyph`. No native element.
  - Classes: none. `ticket-type-menu` and `TicketTypeMenu` appear nowhere in `web/src` or `web/tests` (searched 2026-11-20, after the user asked for the `Ticket` prefix at sign-off).
  - Events and docs: `defineEmits(['pick', 'step'])` with the call-signature `@type` `FieldChip.vue` uses; a JSDoc comment on every prop.
  - Composable state: none; `useFieldChip` gives `open` and `element`.
  - Tests: new `web/tests/TicketTypeMenu.test.js`; peripheral (markup and wiring). `web/tests/TicketBreadcrumbs.test.js` passes unchanged as the proof that the header behaves as before.
- Modify (Phase 2): `web/src/components/ticket/TicketBreadcrumbs.vue`: the code crumb's `DropMenu` and viewer `TypeGlyph` become one `<TicketTypeMenu>`; `typeItems` is `computed(() => (canWrite.value ? menus.value.type : null))`, as `sprintItems` is; `chips.type` is `useTemplateRef('typeMenu')`, as `epic` and `sprint` are; the `DropMenu`, `Button`, `useFieldChip` and `ref` imports go.
- Modify: `web/src/composables/useShortcutTable.js`, the `drawer` group's `rows`: a `T` row after Change the epic.
  - Tests: extends `web/tests/useShortcutTable.test.js`; core (the table decides which key runs).
- Modify: `web/src/composables/useDrawerShortcuts.js`, `actions`: `type: onTicket(() => crumbs.value?.open('type'))`; the JSDoc of `drawer.crumbs` says "The epic, sprint and type menus in the header".
  - Tests: extends `web/tests/useDrawerShortcuts.test.js`; core.
- Modify: `web/src/components/ticket/TicketMeta.vue`: drops the Type `DescriptionItem`, and the imports only it used (`TypeGlyph`, `useFormat` and the `cap` destructure); the header comment's field list drops "type".
  - Tests: extends `web/tests/TicketMeta.test.js` (`reads the terms in order` loses `Type`); peripheral.
- Modify: `web/src/composables/useTicketFields.js`: drops `menus.type`, `names.type`, `typeItems` from the `useFieldMenus` destructure, and `cap` from the `useFormat` destructure; the `@returns` JSDoc types of `menus` and `names` drop `type`.
  - Shared defaults: `menus` and `names` lose `type`; their only caller is `TicketMeta.vue`, changed above.
  - Tests: `web/tests/useTicketFieldsOpen.test.js` keeps passing.

## Confidence notes

- The step behaviour is `triggerKeydown` in `web/src/composables/useDropMenu.js`: a closed `menuitemradio` menu steps on Up, Down, Home and End through `onStep`, and opens on Alt+Down; `DropMenu.vue` emits `step`, which `FieldChip.vue` passes on and `TicketMeta.vue` saves with `step('priority', $event)`.
- `open()` from `useFieldChip` clicks the trigger element (`useComponentElement`), which runs `toggle`; `useTicketBreadcrumbs`'s `open` calls `chip?.element?.scrollIntoView(...)` then `chip?.open()`. `ref({ open, element })` unwraps `element`, a computed, on access, so `chips.type.value.element` is the element.
- A failed save reverts and toasts in `useTicketWrites.js`'s `setFields`, the path the Type chip uses today.
- The read-only board needs a second device: the server grants writes to any request from this machine (`canWrite` in `internal/httpserver/server.go`).
- Untested here: nothing was run while planning.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-10 | VP-1, VP-2 | Task 1 (`useTicketBreadcrumbs.test.js`), Task 2 (`TicketBreadcrumbs.test.js`), guide steps 1 to 5, 11 and 12 |
| US-2 | AC-4, AC-5, AC-6, AC-7 | VP-1, VP-2 | Task 2 (`useShortcutTable.test.js`, `useDrawerShortcuts.test.js`), guide steps 6 to 9 |
| US-3 | AC-8 | VP-1, VP-2 | Task 2 (`TicketBreadcrumbs.test.js`), guide step 14 |
| US-4 | AC-9 | VP-1, VP-2 | Task 3 (`TicketMeta.test.js`), guide step 10 |

## Phase 1: The type menu in the code crumb

One slice: the menu, its key and the removal of the Type row ship together, so the type is always editable in exactly one place.

### Task 1: The type in useTicketBreadcrumbs

**Kind:** core (decides what a type pick or step saves)
**Breaking cases:** `pick('type', 'task')` must save `type`, not `parent` or `sprint` (targets the `crumb === 'epic' ? 'parent' : 'sprint'` ternary sending every non-epic crumb to `sprint`); an epic must still get `menus.type` while `menus.epic` and `menus.sprint` are null (targets the `isEpic` guard).

**Files:**

- Modify: `web/src/composables/useTicketBreadcrumbs.js`
- Test: `web/tests/useTicketBreadcrumbs.test.js`

**Interfaces:**

- Consumes: `useFieldMenus().typeItems(current: string) => MenuItem[]` (keys `feature`, `task`, `bug`, `epic`, labels `Feature`, `Task`, `Bug`, `Epic`, each with `type`, the current one `checked`); `useFormat().cap(s: string) => string`; `useFieldSave(ticket, writes) => { pick(field, key), step(field, key), flushStep() }`.
- Produces: `useTicketBreadcrumbs(ticket, writes, chips?: { epic?, sprint?, type?: Ref<{ open: () => void, element?: HTMLElement } | null> })` returning, beside today's members, `type: ComputedRef<{ label: string }>`, `menus.type: MenuItem[]`, `pick(crumb: 'epic' | 'sprint' | 'type', key: string)`, `step(key: string)`, `flushStep()`, `open(crumb: 'epic' | 'sprint' | 'type')`.

- [x] **Step 1: Tests.** In `useTicketBreadcrumbs.test.js`, add `step: calls.step` and `flushStep: calls.flushStep` (both `vi.fn()` in the hoisted `calls`) to the `useFieldSave` mock, then:
  - `it('names the type')`: a `bug` → `type.value.label` is `Type: Bug`.
  - `it('lists the four types with the current one chosen')`: a `bug` → `menus.value.type.map((i) => i.key)` is `['feature', 'task', 'bug', 'epic']`, and only `bug` is `checked`.
  - `it('gives an epic a type menu')`: an `epic` → `menus.value.type` has four items with `epic` checked, while `menus.value.epic` is null.
  - `it('saves a type pick and a type step as the type')`: `pick('type', 'task')` → `calls.pick` called with `('type', 'task')`; `step('feature')` → `calls.step` called with `('type', 'feature')`; `flushStep()` → `calls.flushStep` called once.
  - `it('opens the type menu')`: with `chips.type` a ref to `{ open: vi.fn(), element: { scrollIntoView: vi.fn() } }`, `open('type')` calls both, as the existing `opens the menu of the chip that matches the crumb` test does for the epic.
- [x] **Step 2: Run them, watch them fail.** `npx --prefix web vitest run web/tests/useTicketBreadcrumbs.test.js` from the repo root (or `npx vitest run tests/useTicketBreadcrumbs.test.js` in `web/`) → the five new tests fail on their assertions (`type` undefined, `menus.value.type` undefined, `pick` calling with `'sprint'`).
- [x] **Step 3: Implement.** In `useTicketBreadcrumbs.js`: take `typeItems` from `useFieldMenus()` and `cap` from `useFormat()`; `type = computed(() => ({ label: `Type: ${cap(ticket().type)}` }))`; `menus` adds `type: typeItems(t.type)`; `pick` becomes:

```js
const FIELD = { epic: 'parent', sprint: 'sprint', type: 'type' };
const pick = (crumb, key) => {
  if (key === OPEN) openTicket(ticket().parent);
  else if (key === BOARD) router.push(boardLink(ticket().sprint));
  else save.pick(FIELD[crumb], key);
};
```

  `step = (key) => save.step('type', key)`, `flushStep = () => save.flushStep()`; return `type`, `step` and `flushStep`. Update the JSDoc (`chips.type`, the return members, and the description: "the type's name and menu, and the functions that step the type and save a stepped type now").
- [x] **Step 4: Run them, watch them pass.** Same command → all pass.
- [x] **Step 5: Commit.** `feat(web): give the drawer's breadcrumbs a type menu`.

### Task 2: The glyph button and the T key

**Kind:** core for the key rows (they decide which key runs what), peripheral for the markup.
**Breaking cases:** `t` with Shift held must not open the type menu (targets a row matching `T` as `t`; `Shift+T` is no row); a viewer pressing `t` must open nothing (targets a `T` row missing `write: true`).

**Files:**

- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue`, `web/src/composables/useShortcutTable.js`, `web/src/composables/useDrawerShortcuts.js`
- Test: `web/tests/TicketBreadcrumbs.test.js`, `web/tests/useShortcutTable.test.js`, `web/tests/useDrawerShortcuts.test.js`

**Interfaces:**

- Consumes: `useTicketBreadcrumbs(...)` → `type: ComputedRef<{ label: string }>`, `menus.value.type: MenuItem[]`, `pick('type', key)`, `step(key)`, `flushStep()`, `open('type')`; `useFieldChip(trigger: Ref) => { open: () => void, element: ComputedRef<HTMLElement | undefined> }`; `DropMenu` `#trigger` slot props `{ open: boolean, toggle: (e: Event) => void, keys: (e: KeyboardEvent) => void }` and `#type` slot `{ item }`.
- Produces: `TicketBreadcrumbs`' exposed `open(crumb: 'epic' | 'sprint' | 'type')`; the drawer row `{ keys: ['T'], label: 'Change the type', key: 't', action: 'type', write: true }`.

- [x] **Step 1: The code crumb.** In `TicketBreadcrumbs.vue`: `const typeTrigger = useTemplateRef('typeTrigger')`, pass `type: ref(useFieldChip(typeTrigger))` in the chips argument, and take `type`, `step` and `flushStep` from `useTicketBreadcrumbs`. In the code crumb, replace `<TypeGlyph :ticket-type="ticket.type" size="default" />` with:

```
DropMenu v-if="canWrite"  (:items menus.type, role "menuitemradio", :keep-open false, name "Type",
                           @pick pick('type', $event), @step step($event))
  #trigger="{ open: shown, toggle, keys }"
    Button ref="typeTrigger" icon size="x-small"
           :aria-label type.label  :title `${type.label} (T)`
           aria-haspopup="menu" :aria-expanded shown aria-keyshortcuts="T"
           @click toggle  @keydown keys
      TypeGlyph :ticket-type ticket.type size="default"
  #type="{ item }"
    TypeGlyph :ticket-type item.type
TypeGlyph v-else  :ticket-type ticket.type size="default" role="img" :aria-label type.label :title type.label
```

  Add `@focusout="flushStep"` on the `nav` `Block`. Update the header comment: the code crumb's glyph opens the type menu for a writer. Check the `TypeGlyph` root takes `role`, `aria-label` and `title` through its attributes (it declares no `inheritAttrs: false`).
- [x] **Step 2: Component tests.** In `TicketBreadcrumbs.test.js` (whose `mount` sets `can_write: true`; give it a second argument `canWrite = true` that sets `can_write`):
  - `it('makes the type glyph the type menu button')`: a `bug` → `nav.querySelector('button[aria-label="Type: Bug"]')` has `title` `Type: Bug (T)`, `aria-haspopup` `menu`, `aria-expanded` `false`, `aria-keyshortcuts` `T`, and comes before `button[aria-label="Copy the ticket code"]` in document order (`compareDocumentPosition`).
  - `it('keeps the code crumb the current page')`: the `li[aria-current="page"]` itself has no `aria-haspopup`.
  - `it('draws a plain named glyph for a viewer')`: `canWrite` false → no `button[aria-label^="Type:"]`, and `[role="img"][aria-label="Type: Bug"]` has `title` `Type: Bug`.
  - `it('gives an epic the type menu')`: an `epic` → `button[aria-label="Type: Epic"]` exists.
- [x] **Step 3: The key row.** In `useShortcutTable.js`'s `drawer` group, after `{ keys: ['Shift', 'E'], label: 'Change the epic', … }`: `{ keys: ['T'], label: 'Change the type', key: 't', action: 'type', write: true }`. In `useDrawerShortcuts.js`, `actions` gains `type: onTicket(() => crumbs.value?.open('type'))` after `epic`, and the `drawer.crumbs` JSDoc reads "The epic, sprint and type menus in the header".
- [x] **Step 4: Key tests.** In `useShortcutTable.test.js`, following `finds the drawer row a key runs`: `it('finds T as Change the type in the drawer, and no row for Shift+T')` (`findRow('drawer', key('t')).action` is `type`; with `shiftKey` and `key: 'T'` the row is undefined or not `type`), and extend `lists the drawer group, and leaves its write rows out for a viewer without write access` so `Change the type` is listed for a writer and absent for a viewer. In `useDrawerShortcuts.test.js`, extend `opens the sprint and the epic menus, and e still edits the description` with `t` calling `open('type')`, and `leaves the sprint and epic keys alone without write access` with `t` doing nothing. Show each key test can fail by removing the `T` row, running, and restoring it.
- [x] **Step 5: Run.** In `web/`: `npm run lint && npm run lint:rules && npx vitest run` → all pass.
- [x] **Step 6: Commit.** `feat(web): change a ticket's type from the glyph in the drawer header`.

### Task 3: The Type row leaves the fields card

**Kind:** peripheral (removes markup and the code only it used)
**Breaking cases:** the Priority, Assignee and Status rows must still open on `P`, `A` and `M` after the removal (targets an `openField` or `chipOf` lookup that relied on the Type chip being first); a ticket with dates must still list Status, Priority, Assignee, Points, Due date and Labels, then its dates (targets the `TicketMetaList` column layout with one row fewer).

**Files:**

- Modify: `web/src/components/ticket/TicketMeta.vue`, `web/src/composables/useTicketFields.js`
- Test: `web/tests/TicketMeta.test.js`

**Interfaces:**

- Consumes: `useTicketFields(ticket, writes, { root, pop })`, whose `menus` becomes `ComputedRef<{ priority: MenuItem[], assignee: MenuItem[] }>` and `names` `ComputedRef<{ priority: string, assignee: string }>`.

- [x] **Step 1: `TicketMeta.vue`.** Remove the `<DescriptionItem term="Type" muted>` block and its `FieldChip`; remove the `TypeGlyph` import, the `useFormat` import and `const { cap } = useFormat();`. The header comment's list reads "(status, priority, assignee, points, due date, labels)".
- [x] **Step 2: `useTicketFields.js`.** `menus` returns `priority` and `assignee` only; `names` returns `priority` and `assignee` only; the `useFieldMenus` destructure drops `typeItems`, and the `useFormat` destructure drops `cap`; the `@returns` JSDoc types of `menus` and `names` drop `type`.
- [x] **Step 3: Test.** In `TicketMeta.test.js`, `reads the terms in order, the fields then the dates` drops `'Type'` from its expected list. Covered by: that test and User Testing Guide step 10.
- [x] **Step 4: Run.** In `web/`: `npm run lint && npm run lint:rules && npx vitest run && npm run build` → all pass.
- [x] **Step 5: Commit.** `feat(web): take the type out of the drawer's fields`.

### Testing

- [x] **Unit** · `useTicketBreadcrumbs.test.js` (type label, menu for a ticket and an epic, pick and step save `type`, `open('type')`), `TicketBreadcrumbs.test.js` (writer button attributes and order, current page, viewer glyph, epic), `useShortcutTable.test.js` (`T` row, no `Shift+T`, writer only), `useDrawerShortcuts.test.js` (`t` opens the type crumb, nothing for a viewer), `TicketMeta.test.js` (no Type term).
- [x] **Feature** · N/A: the web board has no browser test suite; the Manual run below drives the assembled header.
- [x] **Verification** · Spec VP-1 and VP-2: lint, lint:rules (247 pass), 160 files and 1585 tests, and the build pass; on the scratch board the glyph button reads "Type: Bug" with the tooltip "Type: Bug (T)", the menu lists the four types with the current one checked, picks toast "DEV-0076 is now a task", `T`, Alt+Down, Enter and Space open it, the arrows step and save once still or on Tab, Tab reaches Epic, Sprint, the glyph and the copy button in order, the fields card has no Type row, `diskette edit --type` redraws the glyph live, a save with the server stopped toasts "Cannot reach the server." and keeps the glyph, and at 390 px the header is one line with no page scroll and the menu opens as a bottom sheet. The glyph is 8 px into the code crumb (3 px further than before: the button's 1 px border and 2 px padding). The read-only glyph needs a second device: the server grants writes to any request from this machine (`canWrite` in `internal/httpserver/server.go`).

##### Manual *(covers VP-1, VP-2)*

1. In `/storage/development/lioneil/diskette/web`: `npm run lint && npm run lint:rules && npx vitest run && npm run build` → all pass.
2. In `/storage/development/lioneil/diskette`: `go build -o /tmp/diskette ./cmd/diskette`, then `rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/`.
3. In `/tmp/diskette-board`, serve in the foreground: `/tmp/diskette serve --port 7791`, and open http://127.0.0.1:7791/board/DEV-0076 (a bug).
4. In the console: `document.querySelector('nav[aria-label="Ticket location"] button[aria-label="Type: Bug"]')` has `title` `Type: Bug (T)` and `aria-keyshortcuts` `T`; `document.querySelector('[aria-label="Ticket fields"]').innerText` has no `Type`.
5. Click the red bug glyph: the menu lists Feature, Task, Bug (checked) and Epic with their glyphs. Pick Task: the toast reads `DEV-0076 is now a task` and the glyph turns into the blue task glyph.
6. Press `T`: the menu opens; press Escape: focus is on the glyph. Press Up and wait a second: the glyph steps from Task to Feature, one toast reads `DEV-0076 is now a feature`, and the ticket file under `/tmp/diskette-board/docs/dev/backlog/DEV-0076/` reads `type: feature`.
7. In a second terminal: `/tmp/diskette edit DEV-0076 --type bug` in `/tmp/diskette-board`: the glyph turns back into the bug glyph within a second or two.
8. Stop the server with Ctrl+C, pick Feature from the glyph's menu: the error toast shows and the glyph stays the bug glyph. Delete `/tmp/diskette-board`.

## Phase 2: The type menu as its own component

Added 2026-11-19 after review: the code crumb's type menu is a control with its own state, ARIA and keys inside the breadcrumbs' template, which the Vue guide's Componentize and single-responsibility rules make its own component. Nothing visible changes.

### Task 4: TicketTypeMenu.vue

**Kind:** peripheral (moves markup into a component; no logic changes)
**Breaking cases:** `T` must still open the menu after the move (targets `chips.type` pointing at a ref that no longer exposes `open` and `element`); a type stepped with the arrows must still save when focus leaves the header (targets the `step` event not being passed on by the new component).

**Files:**

- Create: `web/src/components/ticket/TicketTypeMenu.vue`
- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue`
- Test: `web/tests/TicketTypeMenu.test.js` (new); `web/tests/TicketBreadcrumbs.test.js` (unchanged, must pass)

**Interfaces:**

- Consumes: `useFieldChip(trigger: Ref) => { open: () => void, element: ComputedRef<HTMLElement | undefined> }`; `DropMenu`'s `#trigger` slot props `{ open: boolean, toggle: (e: Event) => void, keys: (e: KeyboardEvent) => void }` and `#type` slot `{ item }`; `makeItemsProps(overrides)`.
- Produces: `<TicketTypeMenu :ticket-type :items :label :shortcut @pick @step />`, exposing `{ open, element }`.

- [x] **Step 1: `TicketTypeMenu.vue`.** Header comment: the ticket's type glyph; with items it is the button that opens the type menu, with `label` as its accessible name and `label` plus the shortcut as its tooltip, and without items it is a plain glyph named by `label`. Props, emits and expose as below; the template is the code crumb's markup today, with `ticket.type` as `ticketType`, `type.label` as `label`, `menus.type` as `items`, and the tooltip from `shortcut`:

```
<script setup>
props:   ...makeItemsProps({ items: MenuItem[] | null, not required, default null; itemTitle default 'label'; itemValue default 'key' }),
         ticketType: String, required; label: String, required; shortcut: String, default null
emits:   pick, step   (@type {{ (event: 'pick', value: string): void, (event: 'step', value: string): void }})
const tip = computed(() => (props.shortcut ? `${props.label} (${props.shortcut})` : props.label));
const trigger = useTemplateRef('trigger');
const { open, element } = useFieldChip(trigger);
defineExpose({ open, element });

<template>
DropMenu v-if="items" :items :item-title :item-value role="menuitemradio" :keep-open="false" name="Type"
         @pick emit('pick', $event)  @step emit('step', $event)
  #trigger="{ open: shown, toggle, keys }"
    Button ref="trigger" icon size="x-small" :aria-label label :title tip
           aria-haspopup="menu" :aria-expanded shown :aria-keyshortcuts "shortcut || undefined"
           @click toggle  @keydown keys
      TypeGlyph :ticket-type ticketType size="default"
  #type="{ item }"
    TypeGlyph :ticket-type item.type
TypeGlyph v-else :ticket-type ticketType size="default" role="img" :aria-label label :title label
```

- [x] **Step 2: `TicketBreadcrumbs.vue`.** Replace the code crumb's `DropMenu` and its `v-else` `TypeGlyph` with `<TicketTypeMenu ref="typeMenu" :ticket-type="ticket.type" :items="typeItems" :label="type.label" shortcut="T" @pick="pick('type', $event)" @step="step" />`. Add `const typeItems = computed(() => (canWrite.value ? menus.value.type : null));` beside `sprintItems`; replace `typeTrigger` with `const typeMenu = useTemplateRef('typeMenu');` and pass `type: typeMenu` in the chips argument; remove the `DropMenu`, `Button` and `useFieldChip` imports and `ref` from the `vue` import. Keep `@focusout="flushStep"` on the `nav` `Block` and the header comment's sentence about the glyph.
- [x] **Step 3: `TicketTypeMenu.test.js`.** Mount `TicketTypeMenu` as `FieldChip.test.js` mounts `FieldChip`:
  - `it('names the button and its tooltip, with the shortcut')`: `items` the four types with Bug checked, `label` `Type: Bug`, `shortcut` `T` → `button[aria-label="Type: Bug"]` has `title` `Type: Bug (T)`, `aria-haspopup` `menu`, `aria-expanded` `false`, `aria-keyshortcuts` `T`.
  - `it('emits the picked type')`: click the button, click the `Task` `menuitemradio` → `pick` emitted with `task`.
  - `it('emits the stepped type')`: `keydown` `ArrowUp` on the closed button → `step` emitted with `task`.
  - `it('opens the menu through open')`: call the exposed `open()` → `aria-expanded` is `true`.
  - `it('draws a plain named glyph without items')`: `items` null → no `button`, and `[role="img"][aria-label="Type: Bug"]` has `title` `Type: Bug`.
  Show `emits the stepped type` can fail by removing `@step` from the `DropMenu`, running it, and restoring it.
- [x] **Step 4: Run.** In `web/`: `npm run lint && npm run lint:rules && npx vitest run && npm run build` → all pass, with `TicketBreadcrumbs.test.js` unchanged.
- [x] **Step 5: Commit.** `refactor(web): make the drawer header's type menu its own component`.

### Testing

- [x] **Unit** · `TicketTypeMenu.test.js` (button names and tooltip, the tooltip without a shortcut, pick, step, `open()` and the exposed `element`, viewer glyph); `TicketBreadcrumbs.test.js` and `useDrawerShortcuts.test.js` unchanged and passing.
- [x] **Feature** · N/A: the web board has no browser test suite; the Manual run below drives the assembled header.
- [x] **Verification** · Spec VP-1 and VP-2: lint, lint:rules (247 pass), 161 files and 1591 tests, and the build pass on `eddd3e1`; User Testing Guide Setup 2 to 5 and Walkthrough 1 to 9 and 13 held on the scratch board with no visible difference from Phase 1. In step 7 the stepped type's delayed toast was not captured (the browser tool was slower than the save delay); the save on Tab showed at once.

##### Manual *(covers VP-1, VP-2)*

1. Run the checks. In `/storage/development/lioneil/diskette/web`, run `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` → all pass.
2. Drive User Testing Guide steps 1 to 9 and 13 on the scratch board, from its Setup: each holds as written.

## User Testing Guide

*Rehearsed 2026-11-19: driven once, 1 step corrected and re-driven (step 5: where to click before `T`). Steps 1 to 13 held; the dark theme was checked for colour and the menu only.*
*Re-driven 2026-11-19 after the type menu became its own component: Setup 2 to 5 and Walkthrough 1 to 9 and 13 held; at 390 px through a 390 px frame, since the browser window would not resize.*
*Needs you: Walkthrough step 13 (the look in both themes) and step 14 (a second device on your network, such as a phone).*

### Setup

1. Build the board from this branch. In `/storage/development/lioneil/diskette/web`, run:

   ```bash
   npm run build
   ```

2. Build the CLI. In `/storage/development/lioneil/diskette`, run:

   ```bash
   go build -o /tmp/diskette ./cmd/diskette
   ```

3. Copy the repository to a scratch folder. In `/storage/development/lioneil/diskette`, run:

   ```bash
   rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/
   ```

4. Serve it in the foreground. In `/tmp/diskette-board`, run:

   ```bash
   /tmp/diskette serve --port 7791
   ```

5. Open http://127.0.0.1:7791/board/DEV-0076.

### Walkthrough *(covers VP-2)*

1. The drawer header reads `No epic › SPRINT-0005 › DEV-0076`, with the red bug glyph before DEV-0076. Hover the glyph: the tooltip reads "Type: Bug (T)" and a soft gray background with rounded corners appears behind it.
2. Click the glyph: a menu lists Feature, Task, Bug and Epic, each with its glyph, and Bug is checked.
3. Pick Task: the toast reads "DEV-0076 is now a task" and the glyph turns into the blue task glyph.
4. Open http://127.0.0.1:7791/board/DEV-0017, an epic: the header shows only the purple epic glyph, `DEV-0017` and the copy button. Click the glyph: the same menu opens with Epic checked. Press Escape and go back to http://127.0.0.1:7791/board/DEV-0076.
5. Click an empty spot in the drawer, such as the Opened label, to leave focus on the page, then press `T`: the type menu opens. Pick Bug: the glyph turns back into the bug glyph.
6. Press Tab until the Epic crumb is focused; the next two Tabs reach the Sprint crumb and the type glyph, each with the accent focus ring, and one more reaches the copy button.
7. On the focused type glyph (Bug), press Up: the glyph steps to Task without a menu; press Up twice more: it steps to Feature and stays there, since the ends do not wrap. Wait a second: one toast reads "DEV-0076 is now a feature". Press Down twice to step to Bug and press Tab at once: the toast "DEV-0076 is now a bug" shows without the wait.
8. On the glyph, press Alt+Down: the menu opens; press Escape: it closes with focus on the glyph. Press Enter, then Escape; press Space, then Escape: each opens and closes the menu.
9. Press `?`: the Keyboard shortcuts modal lists "Change the type" (T) under "In the ticket drawer", after "Change the epic". Close it.
10. Look at the fields card under the title: it starts with Status, and has no Type row.
11. In a second terminal, in `/tmp/diskette-board`, run:

    ```bash
    /tmp/diskette edit DEV-0076 --type task
    ```

    The glyph turns into the task glyph without a reload. Put it back:

    ```bash
    /tmp/diskette edit DEV-0076 --type bug
    ```

12. Stop the server with Ctrl+C, then pick Feature from the glyph's menu: the error toast "Cannot reach the server." shows and the glyph stays the bug glyph. Start the server again in `/tmp/diskette-board`, then reload the page:

    ```bash
    /tmp/diskette serve --port 7791
    ```

13. Narrow the window to about 390 px: the header stays on one line and the page does not scroll sideways; scroll the crumbs to the end and open the type menu: it opens as a bottom sheet. Switch to the dark theme in Settings and repeat steps 1 and 2.
14. Read-only, on a second device such as a phone. Stop the server with Ctrl+C, then find this machine's LAN address:

    ```bash
    hostname -I
    ```

    In `/tmp/diskette-board`, start the server on that address:

    ```bash
    /tmp/diskette serve --port 7791 --host <LAN address>
    ```

    Open `http://<LAN address>:7791/board/DEV-0076` on the other device: the glyph shows the type with the tooltip "Type: Bug", clicking it opens nothing, and `T` does nothing.

### Cleanup

1. Stop the server with Ctrl+C, then delete the scratch folder:

   ```bash
   rm -rf /tmp/diskette-board
   ```
