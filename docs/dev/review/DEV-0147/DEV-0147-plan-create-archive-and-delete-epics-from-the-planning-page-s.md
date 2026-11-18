# Create, archive and delete epics from the Planning page's Epics card

**Goal:** give each epic in the Planning page's Epics card an actions menu (Open, Show only its tickets, New ticket in this epic, Copy link, Archive, Delete permanently), refuse to delete an epic that tickets name, drop the Planning page's page-level no-match block, and space the New ticket modal's fields evenly.

**Architecture:** the domain's `Service.Remove` refuses an epic that any ticket names as parent, so the CLI and the API refuse too. On the web, a per-card `usePlanningEpicMenu` composable builds the items and runs the picks, mirroring `usePlanningRowMenu`, and a `PlanningEpicMenu.vue` holds its `DropMenu`; `PlanningEpic.vue` gains an `OverflowButton` and the `useContextMenu` gestures. The archive confirmation and the drawer's Delete permanently learn the epic rule in the composables both menus share.

**Tech stack:** Go (domain, `go test`), Vue 3 with `<script setup>`, Vitest with happy-dom, ESLint with the repo's local rules, Stylelint, Prettier, cspell and `vue-tsc`.

## Global constraints

- The spec is `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0147/DEV-0147-spec-create-archive-and-delete-epics-from-the-planning-page-s.md`; its AC-N and VP-N items are the acceptance bar.
- Coding standards: read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing web code.
- No process vocabulary in source, tests or commit messages: no ticket codes, "AC", "Phase", "Task", "spec" or `docs/dev/` paths. Commit subjects are Conventional Commits, subject only, with no trailer and no attribution of any kind.
- No em dash or en dash anywhere, comments and commit messages included.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup.
- Before adding a class, search its kebab-case name in `web/src`, so `local/no-shared-class` passes.
- Menu icons keep today's color: a danger row has its label in the error color and its icon in the accent color, as `DropMenu.vue` draws it. No change to `DropMenu.vue`.
- Servers run in the foreground and are stopped before an agent finishes; none is left running.
- UI states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out.
- The approved visible changes are the ones the spec's Acceptance Criteria and the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0147/progress/mockup/index.html` show; any other visible difference is a regression.
- Commands, from `/storage/development/lioneil/diskette`: `go test ./...`; from `web/`: `npx vitest run <file>`, `npm test`, `npm run lint`.

## Code grounding

- Modify: `internal/domain/move.go`: `Remove` refuses an epic that any ticket, archived ones included, names as parent.
  - Reuse: lists tickets with `s.ix.List(index.Query{All: true})`, as `epicCodes` in `internal/domain/validate.go` lists epics with `index.Query{Types: []string{"epic"}, All: true}`.
  - Layers: the domain changes. The API (`DELETE /api/v1/tickets/{code}?hard=1`, `Server.remove` in `internal/httpserver/writes.go`; without `hard=1` it archives) and the CLI (`deleteCmd` in `internal/cli/delete.go`, `--hard`) call `Remove` and need no change. The MCP server has no delete tool. The web board shows the refusal through `useTicketWrites.remove`, which toasts `e.message`.
  - Tests: `internal/domain/domain_test.go`, a new `TestRemoveRefusesAnEpicThatTicketsName` beside `TestArchiveThenRemove`; core.
- Modify: `web/src/composables/useTicketRemoval.js`: `confirmArchive` asks with the epic wording for an epic.
  - Reuse: `useEpicProgress().progressOf(code).total` counts an epic's tickets on the board, hidden columns left out, as the Epics card counts them; `useBoard().tickets` gives the ticket's type.
  - Events and docs: the JSDoc of `useTicketRemoval` says the archive wording depends on the ticket being an epic.
  - Shared defaults: callers are `useTicketActions.js` (the drawer) and `usePlanningRowMenu.js` (rows, which are never epics); the signature `confirmArchive(code)` does not change.
  - Tests: `web/tests/useTicketRemoval.test.js`; core.
  - Layers: web only; the archive write is `useTicketWrites.archive`, unchanged.
- Modify: `web/src/composables/useTicketActions.js`: the drawer's Delete permanently is disabled with a hint for an epic with tickets.
  - Reuse: `progressOf(code).total` from `useEpicProgress.js`; the `disabled` and `hint` item fields `DropMenu.vue` already renders, as `usePlanningRowMenu.items` sets them for its edge moves.
  - Tests: `web/tests/useTicketActions.test.js`; core.
- Modify: `web/src/composables/usePlanningEpicsSheetState.js`: gains `closeSheet`, moved from `usePlanningEpicsLayout.js`, so the epic menu in the sheet can close it.
  - Reuse: the body of `closeSheet` in `usePlanningEpicsLayout.js` moves as it is.
  - Composable state: `sheetOpen` stays module-level; `closeSheet` is a module-level function over it.
  - Events and docs: `@param` and `@returns` on `usePlanningEpicsSheetState`, now returning `{ sheetOpen, closeSheet }`.
  - Shared defaults: `usePlanningEpicsLayout.js` imports `closeSheet` and returns it under the same name, so `PlanningMainWindow.vue` and `web/tests/usePlanningEpicsLayout.test.js` see no change.
  - Tests: `web/tests/usePlanningEpicsLayout.test.js` ("restores focus to the Epics button for Escape and the close button") keeps covering it; peripheral.
- Create: `web/src/composables/usePlanningEpicMenu.js`: the epic menu's items and picks for one Epics card.
  - Reuse: mirrors `usePlanningRowMenu` in `web/src/composables/usePlanningRowMenu.js` (`items`, `pick` a tick after the menu closes, `showFor`, `toggleFor`, `isOpenFor`), without its module-level registration, because the side card and the sheet each mount a `PlanningEpics`. Actions reuse `onOpen` from `usePlanningEpicsOpen.js`, `filters` from `usePlanningView.js`, `open` from `useNewTicketModal.js` (as `useTicketActions.run` calls `openNewTicket('', { parent: t.code })`), `copyTicketLink` from `useClipboard.js`, `confirmArchive` and `confirmDelete` from `useTicketRemoval(useTicketWrites())`, `progressOf` from `useEpicProgress.js` and `closeSheet` from `usePlanningEpicsSheetState.js`.
  - Composable state: per call, a `current` ref; no module state, no watchers, nothing to dispose.
  - Events and docs: JSDoc with `@param` and `@returns` in the shape of `usePlanningRowMenu`'s.
  - Icons: `IconExternalLink`, `IconFunnel`, `IconPlus`, `IconLink`, `IconArchive`, `IconTrash2`, all existing in `web/src/components/icons/`.
  - Tests: new `web/tests/usePlanningEpicMenu.test.js`, set up as `web/tests/usePlanningRowMenu.test.js` is; core.
  - Layers: web only; every write is an existing one.
- Create: `web/src/composables/useDropMenuHandle.js`: the `show`, `hide` and `open` handle a component that wraps a `DropMenu` exposes. Added while building: `local/no-littering` (`web/eslint/rules/no-littering.js`) keeps functions out of a component's script.
- Create: `web/src/composables/usePlanningEpicGestures.js`: binds `useContextMenu` to an epic's `menu` emit, for the same rule.
- Create: `web/src/components/planning/PlanningEpicMenu.vue`: the epic menu's `DropMenu`.
  - Props: `items` is the `DropMenu`'s own `items` prop, passed through; `DropMenu` declares it with `makeItemsProps` (`web/src/props/makeItemsProps.js`), so this component spreads `makeItemsProps()` for `items` and passes `itemTitle` and `itemValue` through, as `FieldChip.vue` passes them to `DropMenu`.
  - Reuse: mirrors `PlanningRowMenu.vue` (`<DropMenu role="menuitem" :keep-open="false" @pick>`) and `TicketMenu.vue`, which exposes its menu's `open` through `defineExpose`.
  - Tier and composition: a molecule made of the `DropMenu` container.
  - Classes: none.
  - Events and docs: `defineEmits(['pick'])` with `@type {(e: 'pick', key: string) => void}`; JSDoc on the component and on each prop; `defineExpose({ show, hide, open })` delegating to the `DropMenu`.
  - Tests: covered through `web/tests/PlanningEpics.test.js`; peripheral.
- Modify: `web/src/components/planning/PlanningEpic.vue`: gains the actions button, its visibility rule and the context-menu gestures.
  - Props: a new `menuOpen` Boolean, JSDoc "Whether this epic's menu is open."
  - Reuse: `OverflowButton.vue` and `useContextMenu.js`, wired as `PlanningRow.vue` wires them (`useContextMenu(() => menuFor(code), more)`, `@contextmenu`, the `OverflowButton` with `:label="`Actions for ${code}`"`, `:expanded`, `:tabindex="tabbable ? 0 : -1"`).
  - Tier and composition: a molecule: `ListItem`, `Button`, `OverflowButton`, `Flex`, `Block`, `ProgressBar`, `EpicCounts`, `TypeGlyph`.
  - Classes: `planning-epic` (the `ListItem`), `planning-epic-open`, `planning-epic-actions`; each searched in `web/src` and unused today (`planning-epics-actions` in `PlanningEpics.vue` is a different name).
  - Events and docs: `@type {{ (e: 'open', code: string): void, (e: 'menu', code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null): void, (e: 'toggle-menu', code: string, el: HTMLElement): void }}`.
  - Tests: `web/tests/PlanningEpics.test.js`; peripheral.
- Modify: `web/src/components/planning/PlanningEpics.vue`: mounts one `PlanningEpicMenu` per card, wires it to its epics and marks the New epic button.
  - Reuse: `useComponentElement.js` for the card's root element; `usePlanningEpicsOpen.onOpen` for Open.
  - Classes: no new class; the New epic `Button` gains `data-epics-new`, as the Epics button carries `data-epics-button`.
  - Tests: `web/tests/PlanningEpics.test.js`; peripheral.
- Delete: `web/src/components/planning/PlanningNoMatch.vue` and `web/src/composables/usePlanningNoMatch.js`.
  - Shared defaults: `clearAll` in `web/src/composables/usePlanningFilter.js` loses its only caller and is removed with its JSDoc line and its test "clears the text and the menus" in `web/tests/usePlanningFilter.test.js`; `countShown` stays, `usePlanningFilterAnnouncement.js` calls it.
  - Tests: `web/tests/PlanningMainWindow.test.js` ("shows No tickets match and Clear filters when nothing matches") is replaced by a test that no message shows above the groups; peripheral.
- Modify: `web/src/components/planning/PlanningMainWindow.vue`: drops the `PlanningNoMatch` import and its `<PlanningNoMatch />`.
- Create: `web/src/components/controls/SelectField.vue`: a select control that owns its label, its menu, its button and the line for its hint or error. Added 2026-11-18 from the user's review.
  - Props: `...makeControlProps()` (`label`, `hint`, `errorMessages`, `hideDetails`, `disabled`, from `web/src/props/makeControlProps.js`) and `...makeItemsProps()` (`items`, `itemTitle`, `itemValue`, from `web/src/props/makeItemsProps.js`), passed through to the `DropMenu` as `FieldChip.vue` passes them; its own `value` (String, the chosen value's text, drawn by the `SelectButton`) and `name` (String, the `DropMenu`'s `name`, which a screen reader hears before a new value when the arrows step it). Names match Vuetify's.
  - Reuse: `TextField.vue` for the label, field and details layout and its composables (`useControlId`, `useControlHint`, `useErrorMessages`, `useControlDetails`, `useDescribedBy`); the `DropMenu` with a `SelectButton` trigger exactly as `NewTicketModal.vue` draws its selects today (`role="menuitemradio"`, `:keep-open="false"`, `@pick`, `@step`, the trigger slot's `open`, `toggle` and `keys`, the label wired with `aria-labelledby`); `FieldChip.vue` for passing items and slots through. A new control, because no control today pairs a label and a details line with a menu.
  - Tier and composition: a control in `web/src/components/controls/`, made of `Grid` (`gap="x-small"`, as `TextField`), `ControlLabel`, `DropMenu`, `SelectButton`, `Block`, `SlideYTransition`, `ControlErrorMessages` and `ControlHint`.
  - Classes: `select-field`, `select-field-details`, `select-field-details-reserved`, each searched in `web/src` and unused, styled as `.text-field-details` and `.text-field-details-reserved` in `TextField.vue`.
  - Events and docs: `@type {{ (e: 'pick', key: string): void, (e: 'step', key: string): void }}`; a JSDoc comment on the component and on each own prop.
  - Slots: `prepend`, drawn inside the `SelectButton` before the value (the status dot, the priority mark or the epic glyph); `type` and `priority`, passed to the `DropMenu`'s slots of the same name.
  - Tests: new `web/tests/SelectField.test.js`; peripheral (a control's markup), with tests for the details line.
  - Layers: web only.
- Modify: `web/src/components/board/NewTicketModal.vue`: the Title and Points `TextField`s keep their default reserved line (no `hide-details`), and each hand-built select (`Flex`, `ControlLabel`, `DropMenu`, `SelectButton`) becomes one `SelectField`.
  - Shared defaults: no default changes; `SelectButton.vue` is unchanged, so its other caller `TicketLinks.vue` is unaffected.
  - Tests: `web/tests/useNewTicketModal.test.js` and any test that queries the modal's select markup (`nt-<field>` ids, `aria-labelledby`) keep passing.

- Modify: `web/src/components/containers/DropMenu.vue` and `web/src/composables/useDropMenu.js`: two more item fields, `heading` and `indent`. Added 2026-11-18 from the user's review.
  - Reuse: the `separator` item, which the arrows, `rowIndex` and a pick already skip, is the model for `heading`; the outline's group head style in `OutlineRail.vue` (`.outline-rail-group-head`, `.outline-rail-group-label`, `.outline-rail-group-file`) is the model for the heading row's look, moved into `DropMenu.vue` as `drop-menu-heading`, `drop-menu-heading-label`, `drop-menu-heading-detail`.
  - Events and docs: the `MenuItem` typedef in `useDropMenu.js` gains `@property {boolean} [heading]` and `@property {string} [detail]` and `@property {number} [indent]`; the comment at the top of `DropMenu.vue` names both.
  - Classes: `drop-menu-heading`, `drop-menu-heading-label`, `drop-menu-heading-detail`, `drop-menu-item-indent-1`, `drop-menu-item-indent-2`, each searched in `web/src` and unused.
  - Shared defaults: no default changes; an item without the new fields draws as today, so every other menu is unchanged.
  - Tests: `web/tests/DropMenu.test.js` and `web/tests/useDropMenu.test.js`; core (the arrows' and a pick's rules).
- Create: `web/src/composables/useOutlineMenu.js`: the outline's menu items from `useOutline()`, the pick that scrolls to a heading, and the rail's hover and key handlers that open and close the `DropMenu`.
  - Reuse: `useOutline(scroller)` in `web/src/composables/useOutline.js` (`headings`, `groups`, `active`, `LEAST`, `go`); the `show(el, from, at)` and `hide()` the `DropMenu` exposes, as `useContextMenu.js` calls `show` with a point.
  - Composable state: per call; the close delay is a timer released with `onScopeDispose`.
  - Tests: new `web/tests/useOutlineMenu.test.js`; core (the items and the hover rule).
- Modify: `web/src/components/document/OutlineRail.vue`: keeps the `nav`, the track and its marks; replaces the hand-built `Sheet`, group `Flex`es and heading `Button`s with one `DropMenu` fed by `useOutlineMenu`, and drops their styles.
  - Tier and composition: a molecule: `Block`, `Flex` (the track, its existing gaps), `DropMenu`.
  - Classes: removes `outline-rail-popover`, `outline-rail-group`, `outline-rail-group-head`, `outline-rail-group-label`, `outline-rail-group-file`, `outline-rail-heading` and their level and active classes.
  - Tests: through `web/tests/useOutlineMenu.test.js` and the browser; peripheral.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-7 | VP-2 | Task 5 and Task 6, `web/tests/usePlanningEpicMenu.test.js`, `web/tests/PlanningEpics.test.js` |
| US-3 | AC-9, AC-20 | VP-3 | Task 5, `web/tests/usePlanningEpicMenu.test.js` |
| US-4 | AC-10, AC-11, AC-20 | VP-3 | Task 5, `web/tests/usePlanningEpicMenu.test.js` |
| US-6 | AC-13, AC-14, AC-19, AC-20 | VP-4 | Task 2 and Task 5, `web/tests/useTicketRemoval.test.js`, `web/tests/usePlanningEpicMenu.test.js` |
| US-7 | AC-15, AC-16, AC-17, AC-18, AC-19, AC-20 | VP-1, VP-4 | Task 1, Task 3 and Task 5, `internal/domain/domain_test.go`, `web/tests/useTicketActions.test.js`, `web/tests/usePlanningEpicMenu.test.js` |
| US-8 | AC-6 | VP-2 | Task 5, `web/tests/usePlanningEpicMenu.test.js` |
| US-9 | AC-17 | VP-1 | Task 1, `internal/domain/domain_test.go` |
| US-11 | AC-20, AC-21, AC-26 | VP-2, VP-3 | Task 4, Task 5 and Task 6, browser check at 760 and 390 px |
| US-12 | AC-23 | VP-5 | Task 7, `web/tests/PlanningMainWindow.test.js` |
| US-13 | AC-24, AC-25 | VP-5 | Task 9, `web/tests/SelectField.test.js`, browser check |
| US-14 | AC-27, AC-28, AC-29, AC-30, AC-31 | VP-6 | Task 10, `web/tests/DropMenu.test.js`, `web/tests/useDropMenu.test.js`, `web/tests/useOutlineMenu.test.js` |

## Phase 1: Refuse to delete an epic that tickets name

The domain rule alone: testable with `go test` and the CLI, and it ships on its own because the web board already toasts a refused delete.

### Task 1: The delete guard in `Service.Remove`

**Kind:** core (a domain rule every client goes through)
**Breaking cases:** an epic whose only ticket is archived must be refused (the board never loads archived tickets, so this targets a guard that counts only open ones); an epic with three tickets must say "has 3 tickets: move them" and one with one ticket "has 1 ticket: move it" (targets the plural)

**Files:**

- Modify: `internal/domain/move.go` (`Remove`, about line 344)
- Test: `internal/domain/domain_test.go`

**Interfaces:**

- Consumes: `func (s *Service) Get(code string) (api.Ticket, error)`; `func (ix *Index) List(q index.Query) ([]api.Ticket, error)` reached as `s.ix.List`; `fail.New(kind fail.Kind, message, hint string) *fail.Error`.
- Produces: `func (s *Service) Remove(code string) error`, unchanged signature, now returning a `fail.Validation` error for an epic with tickets.

- [x] **Step 1: Write the failing test.** `TestRemoveRefusesAnEpicThatTicketsName` in `internal/domain/domain_test.go`, using `setup(t)` (project key `ABC`): create epic A (`NewTicket{Title: "Checkout", Type: "epic"}`) with three children (`NewTicket{Title: ..., Parent: A.Code}`), epic B with one child that is then archived with `s.Archive`, epic C with no child, and a feature ticket D. Assert `s.Remove(A.Code)` returns `fail.Validation` with `Message == A.Code + " has 3 tickets: move them to another epic first"`; `s.Remove(B.Code)` returns `fail.Validation` with `Message == B.Code + " has 1 ticket: move it to another epic first"`; `s.Remove(C.Code)` and `s.Remove(D.Code)` return nil and `s.Get` then gives `fail.NotFound`; A and B are still found by `s.Get`.
- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain -run TestRemoveRefusesAnEpicThatTicketsName -v` from the repo root: FAIL on the first assertion, because `Remove(A)` returns nil today. Record `Failure seen: <the assertion line>`.
- [x] **Step 3: Implement.** In `Remove`, inside the `s.mutate` callback after `s.Get(code)`: when `t.Type == "epic"`, list every ticket with `s.ix.List(index.Query{All: true})`, count those with `Parent == code`, and when the count is above zero return `fail.New(fail.Validation, msg, "")` with `msg` as `fmt.Sprintf("%s has %d tickets: move them to another epic first", code, n)`, or `fmt.Sprintf("%s has 1 ticket: move it to another epic first", code)` for one. Validation, because its 422 is what the web board toasts; a 409 Conflict is the board's stale-file conflict. Update the doc comment of `Remove` to say it refuses an epic that tickets name.
- [x] **Step 4: Run it, watch it pass.** The same command: PASS. Then `go test ./...`: all pass.
- [x] **Step 5: Commit.** `feat: refuse to delete an epic while tickets name it as their parent`

### Testing

- [x] **Unit** · `internal/domain/domain_test.go` `TestRemoveRefusesAnEpicThatTicketsName`: three open children, one archived child, no child, and a feature ticket.
- [x] **Feature** · N/A: the CLI and the API call `Remove` with no logic of their own; this phase's Manual runs both.
- [x] **Verification** · Spec VP-1. AC-17: pass (VP-1). 2026-11-18: CLI exit 2 with the message for an epic with one open ticket and for one whose only ticket is archived, `deleted` for an empty epic; API `?hard=1` gave 422 with the message for 3 and 1 tickets and 204 for an empty epic; `go test ./...` ok, web suite 1487 passed.

##### Manual *(covers VP-1)*

1. From `/storage/development/lioneil/diskette`, build: `go build -o /tmp/dk-verify/diskette ./cmd/diskette`.
2. Make a scratch project: `mkdir -p /tmp/dk-verify/p && cd /tmp/dk-verify/p && /tmp/dk-verify/diskette init --key ABC`. The steps below run `/tmp/dk-verify/diskette` as `diskette`, and the codes are given in creation order.
3. Create epic `ABC-0001` (`diskette new "Checkout" --type epic`), its child `ABC-0002` (`diskette new "Pay" --parent ABC-0001`), epic `ABC-0003` (`diskette new "Search" --type epic`), its child `ABC-0004` (`diskette new "Index" --parent ABC-0003`), then archive the child with `diskette delete ABC-0004`, and epic `ABC-0005` (`diskette new "Empty" --type epic`).
4. Run `diskette delete ABC-0001 --hard --yes`; expect `error: ABC-0001 has 1 ticket: move it to another epic first` and exit code 2 (`echo $?`).
5. Run `diskette delete ABC-0003 --hard --yes`; expect the same refusal for `ABC-0003`, whose only ticket is archived.
6. Run `diskette delete ABC-0005 --hard --yes`; expect `deleted ABC-0005`.
7. Start `diskette serve` in the foreground in the scratch project, then from a second shell `curl -s -X DELETE -w ' status=%{http_code}' 'http://localhost:<port>/api/v1/tickets/ABC-0001?hard=1'` with the port serve printed (without `?hard=1` the route archives the ticket); expect status 422 and the same message in the JSON `error.message`. Stop serve with Ctrl+C.
8. Cleanup: `rm -rf /tmp/dk-verify`.

## Phase 2: The epic menu

The confirmations, the drawer's Delete and the card's menu. It ships on its own: the board gains the menu with every action working against the Phase 1 server.

### Task 2: The epic wording of the archive confirmation

**Kind:** core (the copy depends on a count rule)
**Breaking cases:** an epic with 26 open tickets and 2 archived ones must say 26 (targets counting hidden columns); an epic with exactly one ticket must say "Its ticket keeps it as its epic." (targets the plural)

**Files:**

- Modify: `web/src/composables/useTicketRemoval.js`
- Test: `web/tests/useTicketRemoval.test.js`

**Interfaces:**

- Consumes: `useEpicProgress(): { progressOf(code: string): { total: number, ... } }`; `useBoard(): { tickets: Ref<object[]> }`; `useConfirmDialog(): { ask(options: { title: string, message: string, action: string, typed?: string }): Promise<boolean> }`.
- Produces: `useTicketRemoval(writes): { confirmArchive(code: string): Promise<boolean>, confirmDelete(code: string): Promise<boolean> }`, unchanged.

- [x] **Step 1: Write the failing tests.** In `web/tests/useTicketRemoval.test.js`, with the board's tickets set through `useBoard().tickets.value` and columns through `useMeta().meta.value` (archived hidden), add: "asks with the epic wording for an epic with tickets" (epic `DEV-0094` with 26 children in `todo` and 2 in `archived`: `ask` is called with `title: 'Archive DEV-0094?'` and `message: 'Its 26 tickets keep it as their epic.'`); "uses the singular for an epic with one ticket" (`message: 'Its ticket keeps it as its epic.'`); "keeps the plain wording for an epic with no tickets and for any other type" (`message: 'It moves to the archived column, hidden from the board.'`).
- [x] **Step 2: Run them, watch them fail.** From `web/`: `npx vitest run tests/useTicketRemoval.test.js`: the first two FAIL on the `message` assertion. Record `Failure seen:`.
- [x] **Step 3: Implement.** `confirmArchive` finds the ticket in `useBoard().tickets`; for `type === 'epic'` it takes `n = progressOf(code).total` and picks the message: `n === 0` the plain one, `n === 1` `'Its ticket keeps it as its epic.'`, else `` `Its ${n} tickets keep it as their epic.` ``. Update the JSDoc.
- [x] **Step 4: Run them, watch them pass.** The same command: PASS.
- [x] **Step 5: Commit.** `feat(web): say an archived epic's tickets keep it as their epic`

### Task 3: Disable the drawer's Delete permanently for an epic with tickets

**Kind:** core (the rule that keeps a delete the server refuses out of reach)
**Breaking cases:** an epic whose tickets are all done must still disable Delete (targets counting only open tickets); an epic with none must enable it

**Files:**

- Modify: `web/src/composables/useTicketActions.js`
- Test: `web/tests/useTicketActions.test.js`

**Interfaces:**

- Consumes: `useEpicProgress(): { progressOf(code: string): { total: number } }`.
- Produces: `useTicketActions(ticket, writes, els): { items: ComputedRef<object[]>, run, open }`; the `delete` item for an epic with tickets is `{ key: 'delete', label: 'Delete permanently', glyph: 'trash-2', danger: true, disabled: true, hint: 'Move its tickets to another epic first' }`.

- [x] **Step 1: Write the failing test.** "disables Delete permanently for an epic with tickets, with the reason" (an epic with three done children: the `delete` item has `disabled: true` and `hint: 'Move its tickets to another epic first'`), and "enables it for an epic with none and for any other type".
- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/useTicketActions.test.js`: FAIL on `disabled`.
- [x] **Step 3: Implement.** In `items`, map the write items so the `delete` item for an epic with `progressOf(code).total > 0` gains `disabled` and `hint`. Update the JSDoc of `useTicketActions`.
- [x] **Step 4: Run it, watch it pass.** The same command: PASS.
- [x] **Step 5: Commit.** `feat(web): disable deleting an epic from the drawer while it has tickets`

### Task 4: Share `closeSheet` with the epic menu

**Kind:** peripheral (a function moves between modules unchanged)
**Breaking cases:** N/A: a move with the same body; the existing layout tests cover it.

**Files:**

- Modify: `web/src/composables/usePlanningEpicsSheetState.js`, `web/src/composables/usePlanningEpicsLayout.js`

**Interfaces:**

- Produces: `usePlanningEpicsSheetState(): { sheetOpen: Ref<boolean>, closeSheet(options?: { restoreFocus?: boolean }): Promise<void> }`. `closeSheet` sets `sheetOpen` to false and, with `restoreFocus`, waits a tick and focuses `document.querySelector('[data-epics-button]')`.

- [x] **Step 1: Implement.** Move `closeSheet` from `usePlanningEpicsLayout.js` into `usePlanningEpicsSheetState.js` as a module-level function; `usePlanningEpicsLayout` takes it from `usePlanningEpicsSheetState()` and keeps returning it. Update both JSDoc blocks.
- [x] **Step 2: Run the tests.** `npx vitest run tests/usePlanningEpicsLayout.test.js`: PASS. Covered by: `tests/usePlanningEpicsLayout.test.js` "restores focus to the Epics button for Escape and the close button".
- [x] **Step 3: Commit.** `refactor(web): share closing the Epics sheet with the components inside it`

### Task 5: `usePlanningEpicMenu`

**Kind:** core (which items a viewer gets, the Delete rule, and what each pick does)
**Breaking cases:** a reader must get exactly Open, Show only its tickets, a separator and Copy link (targets leaking write items); Archive of the middle of three epics must focus the third, of the last must focus the second, of the only one must focus New epic (targets the focus order)

**Files:**

- Create: `web/src/composables/usePlanningEpicMenu.js`
- Test: `web/tests/usePlanningEpicMenu.test.js`

**Interfaces:**

- Consumes:
  - `useMeta(): { canWrite: ComputedRef<boolean> }`
  - `useEpicProgress(): { progressOf(code: string): { total: number } }`
  - `usePlanningView(): { filters: { epic: string[], ... } }` (a reactive object)
  - `useNewTicketModal(): { open(name: string, preset?: { type?: string, priority?: string, assignee?: string, points?: string, sprint?: string, parent?: string }): void }`
  - `useClipboard(): { copyTicketLink(code: string): void }`
  - `useTicketRemoval(writes): { confirmArchive(code: string): Promise<boolean>, confirmDelete(code: string): Promise<boolean> }` with `useTicketWrites()` as `writes`
  - `usePlanningEpicsSheetState(): { closeSheet(options?: { restoreFocus?: boolean }): Promise<void> }`
- Produces:

      usePlanningEpicMenu({ menu, root, sheet, onOpen }) => {
        items: (code: string) => MenuItem[],
        pick: (key: string) => void,
        current: Ref<string>,
        showFor: (code: string, el: HTMLElement, opener?: HTMLElement, at?: { x: number, y: number } | null) => void,
        toggleFor: (code: string, el: HTMLElement) => void,
        isOpenFor: (code: string) => boolean,
      }
      // menu: Ref<{ show(el, opener?, at?): void, hide(): void, open: boolean } | null>, the PlanningEpicMenu
      // root: MaybeRefOrGetter<HTMLElement | null>, the card's root element
      // sheet: MaybeRefOrGetter<boolean>, whether the card is the body of the Epics sheet
      // onOpen: (code: string) => void, the card's handler that opens an epic in the drawer

  The writer's items, in order: `{ key: 'open', label: 'Open', icon: IconExternalLink }`, `{ key: 'only', label: 'Show only its tickets', icon: IconFunnel }`, `{ key: 'new-ticket', label: 'New ticket in this epic', icon: IconPlus }`, `{ separator: true }`, `{ key: 'copy-link', label: 'Copy link', icon: IconLink }`, `{ separator: true }`, `{ key: 'archive', label: 'Archive', icon: IconArchive }`, `{ key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true }` plus `disabled: true, hint: 'Move its tickets to another epic first'` while `progressOf(code).total > 0`. The reader's: open, only, `{ separator: true }`, copy-link.

- [x] **Step 1: Write the failing tests.** In `web/tests/usePlanningEpicMenu.test.js`, set up as `web/tests/usePlanningRowMenu.test.js` is (`vi.mock` for `vue-router`, `useConfirmDialog` with an `ask` spy, `@/api/tickets.js` with `archiveTicket` and `deleteTicket` spies, `useClipboard` with a `copyTicketLink` spy, `useNewTicketModal` with an `open` spy; tickets and meta through `useBoard` and `useMeta`). Cases, each with the key assertion:
  - "gives a writer every item in order": `keys(items('DEV-0094'))` equals `['open', 'only', 'new-ticket', 'separator', 'copy-link', 'separator', 'archive', 'delete']`.
  - "gives a reader Open, Show only its tickets and Copy link": `['open', 'only', 'separator', 'copy-link']`.
  - "disables Delete permanently for an epic with tickets, with the reason": the `delete` item of an epic with 3 tickets has `disabled: true` and that `hint`; an epic with none has neither.
  - "opens the epic through the card's handler": `pick('open')` then a tick calls `onOpen` with the code.
  - "shows only the epic's tickets and keeps the other filters": with `filters.type = ['bug']` and `filters.epic = ['DEV-0090']`, `pick('only')` on `DEV-0094` leaves `filters.epic` equal to `['DEV-0094']` and `filters.type` equal to `['bug']`.
  - "opens New ticket with the epic fixed": the modal's `open` is called with `('', { parent: 'DEV-0094' })`.
  - "copies the link": `copyTicketLink` called with the code.
  - "archives after asking, then focuses the next epic": a root element holding a `[data-epic-list]` with buttons `data-epic` DEV-0090, DEV-0094, DEV-0092 and a `[data-epics-new]` button; after `pick('archive')` on DEV-0094 and the dialog's yes, `archiveTicket` was called and `document.activeElement` is the DEV-0092 button (remove the DEV-0094 button from the root inside the `archiveTicket` spy, as the card would drop it).
  - "focuses the previous epic after the last one goes, and New epic after the only one".
  - "leaves focus alone when the archive is cancelled or refused".
  - "closes the sheet first in a sheet, for Show only its tickets, New ticket, Archive and Delete": with `sheet` true, each pick calls `closeSheet` with `{ restoreFocus: true }` before its action (spy on a mocked `usePlanningEpicsSheetState`), and Copy link does not call it.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/usePlanningEpicMenu.test.js`: FAIL on the first assertion against a stub `usePlanningEpicMenu` whose `items` returns `[]` and whose `pick` does nothing (an import error does not count).
- [x] **Step 3: Implement.** In `web/src/composables/usePlanningEpicMenu.js`, mirror `usePlanningRowMenu`: `items(code)` as listed above; `showFor` sets `current` and calls `toValue(menu)?.show(el, opener, at)`; `isOpenFor(code)` is `current.value === code && toValue(menu)?.open === true`; `toggleFor` hides when open for the code, else shows. `pick(key)` reads `current.value` and runs after `nextTick`, because the menu returns focus to its opener first:

      open       -> onOpen(code)
      copy-link  -> copyTicketLink(code)
      only       -> if (sheet) await closeSheet({ restoreFocus: true }); filters.epic = [code]
      new-ticket -> if (sheet) await closeSheet({ restoreFocus: true }); openNewTicket('', { parent: code })
      archive    -> removeEpic(code, confirmArchive)
      delete     -> removeEpic(code, confirmDelete)

  `removeEpic(code, confirm)`: in a sheet, `await closeSheet({ restoreFocus: true })` and run `confirm(code)`, leaving focus on the Epics button. Otherwise, before asking, find the epic's `[data-epic="code"]` button in `toValue(root)`, its list (`closest('[data-epic-list]')`) and the codes of the button after it and before it; when `await confirm(code)` resolves true, wait a tick and focus the next code's `[data-epic]` button in the root, else the previous one's, else the root's `[data-epics-new]`. On false, do nothing: the dialog has returned focus to the opener.
- [x] **Step 4: Run them, watch them pass.** The same command: PASS.
- [x] **Step 5: Commit.** `feat(web): add the actions of an epic in the Planning page's Epics card`

### Task 6: The actions button, the menu component and the card's wiring

**Kind:** peripheral (markup, styles and event wiring around Task 5's composable)
**Breaking cases:** a long epic title at 390 px must not run under the actions button (targets the overlap at the 40 px touch size); the right click on a done epic must open its menu (targets wiring only the open list)

**Files:**

- Create: `web/src/components/planning/PlanningEpicMenu.vue`
- Modify: `web/src/components/planning/PlanningEpic.vue`, `web/src/components/planning/PlanningEpics.vue`
- Test: `web/tests/PlanningEpics.test.js`

**Interfaces:**

- Consumes: `usePlanningEpicMenu({ menu, root, sheet, onOpen })` returning `{ items, pick, current, showFor, toggleFor, isOpenFor }` (the signature in Task 5); `useContextMenu(menu, anchor): { onContextmenu(e: MouseEvent): void, onKeydown(e: KeyboardEvent): void }` where `menu` is a getter of `{ show(el, from?, at?) }`; `useComponentElement(ref): ComputedRef<HTMLElement | null>`.
- Produces: `PlanningEpicMenu` with prop `items` (from `makeItemsProps`), emit `pick(key: string)`, and `defineExpose({ show, hide, open })`. `PlanningEpic` with the new prop `menuOpen: Boolean` and emits `open(code)`, `menu(code, el, opener?, at?)` and `toggle-menu(code, el)`.

- [x] **Step 1: Write the failing tests.** In `web/tests/PlanningEpics.test.js`: "gives each epic, open and done, an actions button named for it" (buttons named `Actions for DEV-…` for every epic, the Done list opened); "opens the epic's menu from its actions button, with the writer's items" (click the button, the menu's items read Open, Show only its tickets, New ticket in this epic, Copy link, Archive, Delete permanently); "opens the menu on a right click and on Shift+F10 on the epic"; "shows a reader Open, Show only its tickets and Copy link". Update "puts the New epic button, the open list stop, the Done heading, then the done list stop in Tab order" so each list stop is followed by its epic's actions button, as a Planning row's actions button follows its row.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/PlanningEpics.test.js`: FAIL, no button named `Actions for …`.
- [x] **Step 3: Implement.**
  - `PlanningEpicMenu.vue`: the `DropMenu` with `:items`, `role="menuitem"`, `:keep-open="false"`, `@pick="emit('pick', $event)"`, as `PlanningRowMenu.vue` draws it; `defineExpose({ show, hide, open })` delegating to the `DropMenu`'s exposed `show`, `hide` and `open`.
  - `PlanningEpic.vue`: the `ListItem` takes class `planning-epic` and `planning-epic-open` while `menuOpen`, `@contextmenu="onContextmenu"` and `@keydown="onKeydown"` from `useContextMenu(() => ({ show: (el, from, at) => emit('menu', props.epic.code, el, from, at) }), more)`. After the epic's `Button`, an `OverflowButton` with `ref="more"`, `class="planning-epic-actions"`, `size="small"`, `:label="`Actions for ${epic.code}`"`, `:expanded="menuOpen"`, `:tabindex="tabbable ? 0 : -1"` and `@click="emit('toggle-menu', epic.code, $event.currentTarget)"`. Styles, mirroring `.planning-row-actions` and `.planning-row-open` in `PlanningRow.vue`: `.planning-epic { position: relative; }`; `.planning-epic-actions { position: absolute; top: 3px; right: 4px; opacity: 0; }`; shown at `opacity: 1` on `.planning-epic:hover`, `.planning-epic:focus-within` and `.planning-epic-open`; the epic button keeps `background: var(--hover)` under `.planning-epic:hover` and `.planning-epic-open`; `@media (max-width: 760px) { .planning-epic-actions { opacity: 1; } }`; and at `@media (max-width: 640px)`, where an icon button grows to 40 px, `.planning-epic-title { padding-right: 32px; }` so the title never runs under it. Check the values in the browser and adjust only to meet those two rules (the button stays on the code line at desktop width, and the title never runs under it). Update the component's JSDoc.
  - `PlanningEpics.vue`: `const menu = useTemplateRef('menu')`; a template ref on the root `Sheet` read through `useComponentElement`; `const { items, pick, current, showFor, toggleFor, isOpenFor } = usePlanningEpicMenu({ menu, root, sheet: () => props.sheet, onOpen })`; each `PlanningEpic`, in both lists, gets `:menu-open="isOpenFor(e.code)" @menu="showFor" @toggle-menu="toggleFor"` (the `menu` event's arguments after the code map onto `showFor(code, el, opener, at)`); one `<PlanningEpicMenu ref="menu" :items="items(current)" @pick="pick" />` inside the card; the New epic `Button` gains `data-epics-new`. Update the component's JSDoc.
- [x] **Step 4: Run them, watch them pass.** The same command, then `npm test` and `npm run lint` from `web/`: all pass.
- [x] **Step 5: Commit.** `feat(web): open an epic's actions from its button, a right click or the Menu key`

### Testing

- [x] **Unit** · `web/tests/useTicketRemoval.test.js` (26, 1 and 0 tickets, another type); `web/tests/useTicketActions.test.js` (Delete disabled with its reason); `web/tests/usePlanningEpicMenu.test.js` (writer and reader items, Delete rule, each pick, focus after a removal, the sheet closing first).
- [x] **Feature** · `web/tests/PlanningEpics.test.js` (actions buttons on open and done epics, the menu from the button, a right click and Shift+F10, a reader's items, Tab order).
- [x] **Verification** · Spec VP-2, VP-3 and VP-4. 2026-11-18, headless Chrome on a scratch copy at 1440, 1000, 800, 761, 760 and 390 px, light and dark; web suite 1515 passed.
  - AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-21, AC-26: pass (VP-2)
  - AC-8, AC-9, AC-10, AC-11, AC-12, AC-20: pass (VP-3)
  - AC-13, AC-14, AC-15, AC-16, AC-18, AC-19, AC-22: pass (VP-4)

##### Manual *(covers VP-2, VP-3, VP-4)*

1. Make a scratch copy of this repository's tickets: `rm -rf /tmp/dk-board && cp -r /storage/development/lioneil/diskette /tmp/dk-board && cd /tmp/dk-board && git checkout -q feature/DEV-0147-epic-menu`, then `make build`.
2. In the copy, create an epic with one ticket and an empty one: `./diskette new "Menu check one" --type epic`, then `./diskette new "Only child" --parent <that code>`; `./diskette new "Menu check empty" --type epic`; and an epic whose only ticket is archived: `./diskette new "Menu check archived" --type epic`, `./diskette new "Archived child" --parent <that code>`, `./diskette delete <the child's code>`.
3. Run `./diskette serve` in the foreground and open the printed URL's `/planning` page in Chrome at 1440 px wide.
4. Hover the epic DEV-0094 in the Epics card: expect its actions button on the code line, and it hides when the pointer leaves.
5. Tab to the epic's button: expect the actions button to show; press Tab: expect focus on it; press Shift+F10: expect the menu with Open, Show only its tickets, New ticket in this epic, Copy link, Archive and Delete permanently (disabled, label in red, icon in the accent color); hover Delete permanently: expect the tooltip "Move its tickets to another epic first"; press Escape: expect focus back on the actions button.
6. Right-click a done epic (open the Done heading first): expect its menu at the pointer.
7. Pick Show only its tickets on DEV-0094 with a Type filter set: expect only DEV-0094's tickets in the groups and the Type filter kept.
8. Pick New ticket in this epic on "Menu check one": expect the modal's Epic field set to it; create "Second child" and expect the epic's count to read 2 tickets.
9. Pick Archive on "Menu check one": expect "Archive <code>?" and "Its 2 tickets keep it as their epic."; confirm; expect the toast "Archived <code>", the epic gone and focus on the next epic.
10. Pick Delete permanently on "Menu check empty": type its code and confirm; expect "Deleted <code>" and focus on the next epic, else the previous, else New epic.
11. Pick Delete permanently on "Menu check archived" (enabled, since its only ticket is archived): confirm; expect the toast "<code> has 1 ticket: move it to another epic first" and the epic still listed.
12. Open DEV-0094 in the drawer and open its More actions menu: expect Delete permanently disabled with the same reason; pick Archive and expect the epic wording; cancel.
13. From a terminal in the copy, `./diskette delete <an epic's code>`: expect the epic to leave the card without a reload.
14. Switch to the dark theme and repeat steps 4 and 5: expect the button, the menu and the focus ring readable.
15. Resize to 390 px: open the Epics sheet; expect every epic's actions button shown; open a menu: expect a bottom sheet; pick Show only its tickets: expect the sheet to close, focus on the Epics button and the rows narrowed; reopen the sheet and pick Archive: expect the sheet to close before the dialog; check a long title does not run under the actions button.
16. Stop serve with Ctrl+C. Cleanup: `rm -rf /tmp/dk-board`.

## Phase 3: The Planning page's empty state and the New ticket modal's gaps

The two fixes found on the page. Each is independent of the menu and testable on its own.

### Task 7: Remove the page-level no-match block

**Kind:** peripheral (removing a view and its now unused helper)
**Breaking cases:** with a search that matches nothing, every group with rows must still say "No tickets match" (targets removing the groups' messages with the block)

**Files:**

- Delete: `web/src/components/planning/PlanningNoMatch.vue`, `web/src/composables/usePlanningNoMatch.js`
- Modify: `web/src/components/planning/PlanningMainWindow.vue` (the `PlanningNoMatch` import and `<PlanningNoMatch />`), `web/src/composables/usePlanningFilter.js` (`clearAll`, its JSDoc line and its return entry)
- Test: `web/tests/PlanningMainWindow.test.js`, `web/tests/usePlanningFilter.test.js`

- [x] **Step 1: Replace the test.** In `web/tests/PlanningMainWindow.test.js`, replace "shows No tickets match and Clear filters when nothing matches" with "shows no message above the groups when nothing matches": the same setup (`filters.label = ['nothing-has-this']`, `text.value = 'zzz'`); assert the page text does not contain `No ticket in a sprint or the backlog matches the search and filters.`, has no button named Clear filters, and the group still contains `No tickets match`. In `web/tests/usePlanningFilter.test.js`, delete "clears the text and the menus".
- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/PlanningMainWindow.test.js`: FAIL, the block's text is present.
- [x] **Step 3: Implement.** Delete the two files, the import and the element in `PlanningMainWindow.vue`, and `clearAll` in `usePlanningFilter.js`.
- [x] **Step 4: Run it, watch it pass.** The same command, then `npx vitest run tests/usePlanningFilter.test.js`: PASS.
- [x] **Step 5: Commit.** `fix(web): drop the Planning page's message above groups that already say nothing matches`

### Task 8: Even gaps in the New ticket modal

*Superseded 2026-11-18 by Task 9: the user rejected hiding the line; its commit is reverted by Task 9.*

**Kind:** peripheral (a prop on two fields)
**Breaking cases:** an empty Title submit must still show "Title is required" under the field (targets hiding the error with the empty line); a Points of -1 must show its error

**Files:**

- Modify: `web/src/components/board/NewTicketModal.vue` (the Title and the Points `TextField`)

- [x] **Step 1: Implement.** Add `hide-details="auto"` to both `TextField`s.
- [x] **Step 2: Run the tests.** `npx vitest run tests/useNewTicketModal.test.js tests/TextField.test.js`: PASS. Covered by: User Testing Guide step 16 and this phase's Manual, steps 3 to 5.
- [x] **Step 3: Commit.** `fix(web): space the New ticket modal's fields evenly`

### Task 9: A hint and error line under every field of the New ticket modal

**Kind:** peripheral (a control's markup and the modal's use of it)
**Breaking cases:** "Title is required" must appear without moving the Type row by a pixel (targets a line that is not reserved); a select must still change its value with the arrow keys on its closed button and announce it (targets losing the `DropMenu`'s `step` and `name` in the move)

**Files:**

- Create: `web/src/components/controls/SelectField.vue`
- Modify: `web/src/components/board/NewTicketModal.vue`
- Test: `web/tests/SelectField.test.js`

**Interfaces:**

- Consumes: `makeControlProps()` returning `label`, `hint`, `errorMessages`, `hideDetails` (`false` keeps the line, `'auto'` shows it only with a message, `true` never renders it) and `disabled`; `makeItemsProps(overrides?)` returning `items`, `itemTitle`, `itemValue`; `useControlDetails(props): { hasDetails, reservesDetails }`; `DropMenu` props `items`, `role`, `keepOpen`, `name`, emits `pick(key)` and `step(key)`, slots `trigger({ open, toggle, keys })`, `type({ item })`, `priority({ item })`; `SelectButton` props `value`, `expanded`, `disabled`, default slot for the lead glyph.
- Produces: `<SelectField label items value name disabled hint error-messages hide-details @pick @step>` with slots `prepend`, `type`, `priority`.

- [x] **Step 1: Write the tests.** `web/tests/SelectField.test.js`: "keeps an empty 16 px line for the hint or error by default" (a `.select-field-details-reserved` block is rendered with no message); "renders no line with hide-details" ; "shows an error in the line and marks the button invalid" (`error-messages="Pick one"`: the text shows and the button has `aria-invalid="true"` and `aria-describedby` naming the message's id); "shows the hint while there is no error"; "names the button with the label and the value" (`aria-labelledby` lists the label's id and the button's id); "emits pick with the item's key". Run them against a stub `SelectField.vue` that renders only its `SelectButton` and watch them fail at an assertion.
- [x] **Step 2: Implement `SelectField.vue`.** Mirror `TextField.vue`'s template order (label, field, details) and its details style; move the select markup from `NewTicketModal.vue` into it unchanged in behaviour.
- [x] **Step 3: Use it in the modal.** Remove `hide-details="auto"` from the Title and Points `TextField`s; replace each hand-built select with a `SelectField`, keeping its id, its lead glyph in `prepend`, and the `type` and `priority` slots.
- [x] **Step 4: Run the tests.** `npx vitest run tests/SelectField.test.js tests/useNewTicketModal.test.js`, then `npm test` and `npm run lint` from `web/`: all pass.
- [x] **Step 5: Check in the browser.** At 1440 and 390 px, light and dark: every field has the line; measure each field's top before and after Create with an empty Title, and after Points -1 with a title: no field moves; the arrows on a closed select still change its value.
- [x] **Step 6: Commit.** `fix(web): keep a hint and error line under every field of the New ticket modal`

### Testing

- [x] **Unit** · `web/tests/usePlanningFilter.test.js` without `clearAll`'s test.
- [x] **Feature** · `web/tests/PlanningMainWindow.test.js` "shows no message above the groups when nothing matches".
- [x] **Verification** · Spec VP-5. AC-23: pass (VP-5). AC-24: pass (VP-5). AC-25: pass (VP-5). 2026-11-18, after Task 9 and the shared hint and error line: every field, select or text, has a 16 px line; no field moves (0 px) when "Title is required" or "Points are a whole number" appears, at 1440 and 390 px, light and dark; web suite 1547 passed.

##### Manual *(covers VP-5)*

1. In a scratch copy (`rm -rf /tmp/dk-board && cp -r /storage/development/lioneil/diskette /tmp/dk-board && cd /tmp/dk-board && make build`), run `./diskette serve` in the foreground and open `/planning` in Chrome at 1440 px.
2. Type `zzzq` in the search field: expect no message above the groups, and "No tickets match" in each group that has tickets.
3. Press the board's New ticket button: in the modal, expect an empty line under every field, select or text, and the rows the same distance apart; note each field's top in DevTools.
4. Press Create with an empty Title: expect "Title is required" in the line under Title and no field moving from the top you noted; type a title and expect the message gone.
5. Type a title, enter -1 in Points and press Create: expect "Points are a whole number" in the line under Points, from the modal's own check, no field moving, and no ticket created.
6. Stop serve with Ctrl+C. Cleanup: `rm -rf /tmp/dk-board`.

## Phase 4: The drawer's outline on `DropMenu`

The outline rail's list becomes the board's one menu. It ships on its own: the drawer keeps working with the old list until this phase lands.

### Task 10: `DropMenu` heading rows and indents, and the outline on them

**Kind:** core (the arrows' and a pick's rules in `useDropMenu`, and the outline's items and hover rule)
**Breaking cases:** a menu whose first row is a heading must put the first arrow-down on the first item, never on the heading (targets the skip rule); with three groups, picking the second group's fourth heading must call `go` with that heading's index in `headings`, which is not 4 (targets mixing a row's place with a heading's index)

**Files:**

- Modify: `web/src/components/containers/DropMenu.vue`, `web/src/composables/useDropMenu.js`, `web/src/components/document/OutlineRail.vue`
- Create: `web/src/composables/useOutlineMenu.js`
- Test: `web/tests/DropMenu.test.js`, `web/tests/useDropMenu.test.js`, `web/tests/useOutlineMenu.test.js`

**Interfaces:**

- Consumes: `useOutline(scroller): { headings: Ref<{ text: string, level: number }[]>, groups: Ref<{ label: string, file: string, items: number[] }[]>, active: Ref<number>, LEAST: number, go: (n: number) => void }`; the `DropMenu` handle `{ show(el, from?, at?: { x, y } | null): Promise<void>, hide(): void, open: boolean }`.
- Produces: item fields `heading: boolean`, `detail: string`, `indent: 0 | 1 | 2`; `useOutlineMenu(scroller, menu, track) => { shown, items, pick, onPointerenter, onPointerleave, onKeydown }`, where `items` per group is `{ heading: true, label: g.label, detail: g.file }`, then `{ key: String(n), label: headings[n].text, indent: level - 1 clamped to 0..2, role: 'menuitemradio', checked: n === active }` for each of its headings, and `{ separator: true }` between groups; `pick(key)` calls `go(Number(key))`.

- [x] **Step 1: Write the failing tests.** `web/tests/useDropMenu.test.js`: "skips heading rows with the arrows, Home and End"; "never picks a heading row". `web/tests/DropMenu.test.js`: "draws a heading row with its label and detail, outside the menu's items" (the row is not a `menuitem` and has no `tabindex`); "indents an item by its indent". `web/tests/useOutlineMenu.test.js`: "builds a heading row per group, its headings indented by level, and separators between groups"; "checks the heading in view"; "picks a heading by its index in the outline" (the breaking case above); "opens the menu at the rail on pointer enter and closes it after the pointer leaves the rail and the menu"; "opens it from Enter, Space and the Down arrow on the focused rail". Run them against stubs and watch each fail at an assertion.
- [x] **Step 2: Implement `DropMenu`'s heading and indent.** The heading row's look moves from `OutlineRail.vue`'s group head (`padding: 4px 8px 3px`, `font-size: var(--fs-xs)`, label bold in `--text`, detail dim with an ellipsis), adjusted to `DropMenu`'s row padding; an indent step is 12 px.
- [x] **Step 3: Implement `useOutlineMenu` and rebuild `OutlineRail.vue` on it.** The menu opens at the rail's top left (`at` from the track's rect), as the popover sits today; the close waits about 200 ms after the pointer leaves both, so moving from the rail into the menu keeps it open. Delete the old list markup and styles.
- [x] **Step 4: Run the tests.** The three files, then `npm test` and `npm run lint` from `web/`: all pass.
- [x] **Step 5: Check in the browser.** A ticket with headings in the drawer, DEV-0094 for one, at 1440 px, light and dark: hover, the keyboard, a pick into a closed document, the heading in view checked, and an outline row's height and padding against an epic menu row's on the Planning page. Check what the rail does at 390 px today and keep it.
- [x] **Step 6: Commit.** `refactor(web): list the drawer's outline in the shared drop menu`

### Testing

- [x] **Unit** · `web/tests/useDropMenu.test.js`, `web/tests/DropMenu.test.js`, `web/tests/useOutlineMenu.test.js`.
- [x] **Feature** · N/A: the drawer's outline has no feature test today; the browser check stands in.
- [x] **Verification** · Spec VP-6. 2026-11-18, headless Chrome at 1440 px, light and dark: AC-27, AC-28, AC-29, AC-30, AC-31: pass (VP-6). Outline item 29.59 px, the same as the New ticket Sprint menu's icon-less item, padding 7px 10px as the epic menu's; the menu is 300 px on a wide drawer and 240 px on a 280 px one; the rail reads Outline with aria-haspopup menu and aria-expanded; other menus unchanged.

##### Manual *(covers VP-6)*

1. From `/storage/development/lioneil/diskette`, `make build`, then `./diskette serve` in the foreground; open the printed URL in Chrome at 1440 px.
2. Open DEV-0147 in the drawer (`/board/DEV-0147` on the board, or click its row on the Planning page), then open its plan from the Documents section: the document drawer's rail outlines the plan, whose headings run from level 1 to level 3.
3. Hover the marks in the drawer's left gutter: expect a menu like the epic menu, with the group label and the file name as a heading row and the headings below it, level 2 and 3 indented, the heading in view ticked, at most 300 px wide with long headings cut by an ellipsis.
4. Move the pointer from the rail into the menu: it stays open; move it away from both: it closes.
5. Tab to the rail and press the Down arrow: the menu opens with focus on the heading in view; the arrows never stop on a heading row; press Enter on another heading: the drawer scrolls to it.
6. Back in DEV-0147's ticket drawer, collapse the Comments section if it has one, and pick a comment's heading from the outline: the section expands and the drawer scrolls to it. With no comments, skip this step.
7. On the Planning page, open an epic's menu and compare an item with an outline item in DevTools: expect the same padding (7px 10px) and font; the epic item is taller by its 18 px icon, and an outline item is as tall as an item of the New ticket modal's Sprint menu, which has no icons.
8. Switch to the dark theme and repeat step 3. Stop serve with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-11-18: driven once, every step passed; the wording of steps 4, 5 and 13 corrected to what the drive saw. Steps 16 and 17, rewritten for the modal's field lines and the outline menu, driven again and passed.*
*Needs you: nothing.*

### Setup

1. Make a scratch copy of the repository on the branch: `rm -rf /tmp/dk-guide && cp -r /storage/development/lioneil/diskette /tmp/dk-guide && cd /tmp/dk-guide && git checkout -q feature/DEV-0147-epic-menu && make build`.
2. In `/tmp/dk-guide`, create the test epics: `./diskette new "Guide epic" --type epic` (note its code as E1), `./diskette new "Guide child" --parent E1`, `./diskette new "Guide empty" --type epic` (E2), `./diskette new "Guide archived" --type epic` (E3), `./diskette new "Archived child" --parent E3` (note it as C3), `./diskette delete C3`.
3. Run `./diskette serve` in the foreground and open the URL it prints, then the Planning page, in Chrome at 1440 px wide.

### Walkthrough *(covers VP-2, VP-3, VP-4, VP-5, VP-6)*

1. Hover E1 in the Epics card: the actions button shows on its code line, and hides when the pointer leaves.
2. Click E1's actions button: the menu reads Open, Show only its tickets, New ticket in this epic, Copy link, Archive, Delete permanently; Delete permanently is greyed out, and hovering it shows "Move its tickets to another epic first". Press Escape: focus returns to the actions button.
3. Right-click E2: its menu opens at the pointer, with Delete permanently enabled.
4. Focus E1's button with Tab and press Shift+F10 (or the Menu key): its menu opens at the actions button, under it, or above it when there is no room below. Pick Open: E1 shows in the drawer. Close the drawer.
5. Set the Type filter to Feature, then pick Show only its tickets on E1: the groups show only E1's tickets, the Epic filter button reads "Epic 1" with E1 checked in its dropdown, and Type is still Feature. Clear the filters.
6. Pick New ticket in this epic on E1: the New ticket modal's Epic field reads E1. Create "Second child": E1's counts read 2 tickets.
7. Pick Copy link on E2 and paste somewhere: the link opens E2.
8. Pick Archive on E1: the dialog asks "Archive E1?" with "Its 2 tickets keep it as their epic." Confirm: the toast reads "Archived E1", E1 leaves the card and focus is on the next epic.
9. Pick Delete permanently on E2, type its code and confirm: the toast reads "Deleted E2", and focus is on the next epic, else the previous one, else New epic.
10. Pick Delete permanently on E3 (enabled, its only ticket is archived) and confirm: the toast reads "E3 has 1 ticket: move it to another epic first", and E3 stays.
11. Open E3 in the drawer and open More actions: Delete permanently is enabled, since the board does not load the archived ticket, and Archive asks with "It moves to the archived column, hidden from the board." Cancel.
12. In a second terminal in `/tmp/dk-guide`, run `./diskette delete E3`: E3 leaves the card without a reload.
13. Switch to the dark theme and repeat step 2 on DEV-0094, since E1 was archived in step 8: the button, the menu, the red Delete label and the focus ring read clearly.
14. Resize the window to 390 px. Open the Epics sheet: every epic shows its actions button. Open one's menu: it rises as a bottom sheet. Pick Show only its tickets: the sheet closes, focus is on the Epics button and the rows show that epic's tickets.
15. Back at 1440 px, type `zzzq` in the Planning search: no message shows above the groups, and each group with tickets says "No tickets match". Clear the search.
16. Open New ticket: every field, Title, Type and Priority, Lane and Assignee, Points and Sprint, and Epic, has an empty line under it, and the rows are evenly spaced. Press Create with no title: "Title is required" shows in the line under Title, and nothing else in the form moves.
17. Open DEV-0094 in the drawer and hover the marks in its left gutter: the outline opens as a menu like the epic menu, with "Ticket" and its file as a heading row and the headings below it, spaced as the epic menu's rows (the epic menu's rows are a little taller for their icons); pick a heading and the drawer scrolls to it.

### Cleanup

1. Stop serve with Ctrl+C, then `rm -rf /tmp/dk-guide`.
