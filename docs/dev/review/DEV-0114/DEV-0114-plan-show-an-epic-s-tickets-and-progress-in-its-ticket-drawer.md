# Show an epic's tickets and progress in its ticket drawer

> **For agentic workers:** REQUIRED: use the delegating skill to build this plan task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** an epic's ticket drawer gets a Tickets section (count, progress line and bar, one row per ticket with the open ones first), a writer adds a ticket to the epic from an Add button, Shift+C or the drawer's more actions menu and the drawer stays on the epic, the New ticket modal gains an Epic field, and `POST /api/v1/tickets` accepts `parent`, every drawer section (Links, Tickets, Documents, Comments) collapses from its heading and stays collapsed across tickets, an epic's drawer header drops its crumbs, as the spec `DEV-0114-spec-show-an-epic-s-tickets-and-progress-in-its-ticket-drawer.md` in this folder states.

**Architecture:** the API change is one field in `createRequest`, since the domain already validates a parent. The web board reads the section's rows and numbers from the loaded tickets through `useEpicProgress().progressOf`, so it makes no request of its own. A new `useEpicTickets.js` holds the rows, the progress line and the roving keys; `EpicTickets.vue` and `EpicTicketRow.vue` draw them. The New ticket modal gets a `parent` field that the `parent` preset of `open(name, preset)` fixes, and the modal stays on the epic when its fixed parent is the ticket the drawer shows. A new `useDrawerCollapse.js` remembers the collapsed sections per project folder, `SectionHeader.vue` becomes the collapsible heading all four sections use, and `TicketBreadcrumbs.vue` leaves out an epic's two crumbs. Tasks 7a to 7c build these before Task 9 builds the Tickets section on them.

**Tech stack:** Go (`net/http`, the `domain` package), Vue 3 (`<script setup>`, composables), Vitest with happy-dom, ESLint with the project's `local/*` rules, Stylelint, Prettier, cspell, vue-tsc.

## Global constraints

- Conventional Commits subject only, no trailers and no attribution of any kind (every subagent dispatched for this plan inherits this rule), no ticket code, phase, task or criterion number in a source file, a test name or a source commit message. A commit whose diff is only files under `docs/dev/` may name `DEV-0114`.
- No em dash or en dash anywhere, code comments included. Comments and docstrings follow `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` (an installed copy: never edit it): a JSDoc comment on each `defineProps` key, a call-signature `@type` on `defineEmits`, `@param` and `@returns` on composables.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
- When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
- Before adding a component, search for its kebab-case name as an existing class: `local/no-shared-class` gives a same-named class to the new component and fails every other user of it.
- A claim that the code "already does X", in a spec, shape or brief, cites the file and the function that does it.
- A brief lists every visible change the user approved; any other visible difference is a regression to fix. The approved visible changes are the Tickets section in the epic's drawer (heading with count, Add button, progress line and bar, the rows, the empty message), the Epic field of the New ticket modal and the "New ticket in this epic" menu item and shortcut row, the collapsible heading of every drawer section (the title, count and chevron as one button, the chevron hanging in the drawer body's left padding and turned -90 degrees while collapsed, a collapsed section showing its heading with its count and Add button only), and the epic's drawer header showing only its glyph, code and copy button with no epic and sprint crumbs while a ticket's header keeps them, as drawn in the approved mockup `/storage/development/lioneil/diskette/docs/dev/review/DEV-0114/progress/mockup/index.html` (the UI tasks build to it) in the states default, empty, read-only, 390 px and collapsed.
- A UI brief lists the states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out, so CSS with no effect passes the unit suite.
- A claim about a library's behaviour, in a spec, plan or brief, is proven by running it with the version the repo pins.
- Servers run in the foreground and are stopped before the agent finishes; none is left running.
- Classes are named after their component in whole words (`.epic-ticket-row-button` in `EpicTicketRow.vue`), never a `dk-` prefix; layout goes through `components/containers/`. New UI is split into components, never inlined into a big template. Controls own their parts. Match Vuetify's prop names.
- Branch `feature/DEV-0114-epic-tickets-in-drawer` in `/storage/development/lioneil/diskette`, no worktree. An issue found while working this ticket is fixed in this ticket and noted in `progress/`; points rise on the ticket, and only rework past 8 points splits.
- No per-task reviewer. One whole-ticket review runs after the last phase.
- Commands: Go tests run from `/storage/development/lioneil/diskette` (`go test ./internal/httpserver -count=1`); web commands run from `/storage/development/lioneil/diskette/web`: tests `npx vitest run <files>`, lint `npx eslint <files> --max-warnings 0`, `npx stylelint "<files>"`, `npx prettier --check <files>`, types `npm run lint:types`, spelling `npx cspell --no-progress <files>`.

## Code grounding

Layers, for the work as a whole: the server (`internal/httpserver/writes.go`) changes by one request field; the domain (`internal/domain/create.go` `NewTicket.Parent`, `internal/domain/validate.go` `checkParent`), the CLI (`internal/cli/new.go`, `--parent`) and the MCP `ticket_create` tool (`internal/mcpserver/tools.go`, `Parent` of the create input) already take and validate `parent` and do not change; the web board changes by the section, the shortcut, the menu item, the modal's field, the collapsible section headings and the epic's header.

- Modify: `internal/httpserver/writes.go` (`createRequest`, `create`): `Parent string` with the JSON key `parent`, passed as `domain.NewTicket.Parent`.
  - Reuse: the `edit` handler in the same file passes `Parent: in.Parent` the same way; `checkParent` already gives the three refusals, so no new validation is written.
  - Shared defaults: a client that sends no `parent` leaves the field empty, which `checkParent` accepts; `decodeBody` refuses unknown fields, so a request with `parent` fails today with `unknown field "parent"`, which is the failing assertion of Task 1.
  - Tests: `internal/httpserver/writes_test.go` (new `TestACreateTakesAParentEpic`, using the file's `twins` and `request` helpers), `core`.
- Modify: `web/src/api/tickets.js` (`createTicket`): the JSDoc `fields` type gains `parent?: string`. The repo has no API reference page, so this JSDoc and the doc comments of `createRequest` and `create` are the route's documentation. Tests: `peripheral`, a comment.
- Modify: `web/src/composables/useFieldMenus.js` (new `epicItems`): the items of an epic menu.
  - Reuse: the `epic` entry of `menus` in `web/src/composables/useTicketBreadcrumbs.js` builds exactly these items (the epics except the ticket itself as `${code} ${title}`, then `No epic`, marked by `mark`); `epicItems` is that code moved into `useFieldMenus.js` next to `sprintItems`, so the crumb and the modal share it. The design names `useFieldMenus` for the modal's items, but it had no epic menu; this adds it.
  - Shared defaults: callers of the crumb's epic menu are `TicketBreadcrumbs.vue` and Shift+E (`useDrawerShortcuts` `epic` action, through `crumbs.open('epic')`); their items stay equal, which `web/tests/useTicketBreadcrumbs.test.js` ("lists Open, the other epics and No epic, with the parent chosen") proves unchanged.
  - Tests: `web/tests/useFieldMenus.test.js` (extend), `core`.
- Modify: `web/src/composables/useTicketBreadcrumbs.js` (`menus`): the epic list becomes `epicItems(tickets.value, t.parent || '', t.code)`; the `mark` import it no longer uses is removed.
- Modify: `web/src/composables/useNewTicketModal.js` (`blank`, `menus`, `chosen` through `menus`, `pick`, `isDisabled`, `submit`): `parent` form field, the `parent` menu, the Epic type item disabled while `parent` is fixed, `parent` sent on create, and the stay rule.
  - Reuse: the sprint handling in the same file is the pattern (`fixed`, `isDisabled`, the `menus.type` mapping, `pick`'s `type` branch); `useFieldMenus().epicItems` for the items; `useAnnounce().announce` (`web/src/composables/useAnnounce.js`) for the announcement; `useTicketRoute().code` for the open ticket.
  - Decision, how Create stays on the epic: no new open option and no record of the opener. `open('', { parent: code })` already puts `parent` in `fixed`, so `submit` stays when `fixed` includes `parent`, the form's `parent` is set, and `useTicketRoute().code` equals it (the drawer shows that epic). Rejected: a third `open` argument such as `{ stay: true }` (a second flag every caller must pass consistently) and storing the opener control (the overlay already does, see below). Callers checked: `KanbanColumn.vue` (`open(lane)`, no preset) and `useShortcuts.js` `newTicket` (`open(lane)`) have an empty `fixed`, so they open the new ticket as today; `usePlanningNewTicket.js` passes `{ type: 'epic' }` or `{ sprint }`, never `parent`, so it opens the new ticket as today; a modal with the Epic field chosen by hand has no `parent` in `fixed`, so it opens the new ticket as today.
  - Focus: `useOverlay().open` records `document.activeElement` and `close()` returns focus to it in `nextTick` (`web/src/composables/useOverlay.js`), so the Add button (focused by its press) and the element focused for Shift+C get focus back on a create and on a cancel. The menu item is the exception, handled in `useTicketActions.js` below.
  - Shared defaults: every caller of `useNewTicketModal()` reads the same module-level `form`; `blank()` gains `parent: ''`, which no caller spells out (`web/tests/useNewTicketModal.test.js` resets `form` with an object literal that has no `parent`, which is falsy, so it still holds).
  - Composable state: unchanged, the module-level `fixed`, `form` and the detached `effectScope`.
  - Storage: none.
  - Tests: `web/tests/useNewTicketModal.test.js` (extend; its `useBoard` mock becomes `{ columns, tickets }`), `core`.
- Modify: `web/src/composables/useTicketWrites.js` (`create`): a second optional argument `message?: (saved) => string` that replaces the toast text `Created ${saved.code}`. Callers: only `useNewTicketModal.js` calls `create` (checked with `grep -rn "create(" web/src`). Tests: `web/tests/useTicketWrites.test.js` (extend; its `@/api/tickets.js` mock gains `createTicket`), `core`.
- Modify: `web/src/components/board/NewTicketModal.vue`: a `parent` row labelled "Epic" after the Sprint row.
  - Props: none declared. Reuse: the template already renders each `rows` entry through `ControlLabel`, `DropMenu` and `SelectButton` with `menus[field]`, `chosen(field)`, `isDisabled(field)` and `pick(field, key)`, so the new field is one more `rows` entry and no markup.
  - Tier and composition: container (a modal made of molecules); no native element added. Classes: none added. Events and docs: unchanged. Icons: none. Layers: web only.
  - Tests: `peripheral`, covered by `useNewTicketModal.test.js` and User Testing Guide steps 6 to 8.
- Create: `web/src/composables/useEpicTickets.js`: the Tickets section's rows, progress line and keys.
  - Reuse: `useEpicProgress().progressOf` (`web/src/composables/useEpicProgress.js`) for the tickets and counts; `useBoard().isResolved` for the open and done split; `useFormat().count` for the singular and plural (`web/src/composables/useFormat.js`); the keys mirror `usePlanningEpicsNavigation.js` (`stepIn`, `isTabbable`, `onFocusin`, `onKeydown`). A new unit is needed because the card's navigation has two lists and module-level state, and the section has one list that resets with the drawer.
  - Composable state: a per-call `current` ref (the last focused row), no module state and no watcher, so no scope or `onScopeDispose` is needed.
  - Storage: none. Shared defaults: none changed. Layers: web only.
  - Events and docs: `@param` and `@returns` on the composable. Tests: `web/tests/useEpicTickets.test.js` (new), `core`.
- Create: `web/src/components/ticket/EpicTickets.vue`: the section.
  - Props: `epic` (the ticket) and `writable` (Boolean); neither comes from a factory in `web/src/props/`.
  - Reuse: the collapsible `SectionHeader.vue` (Task 7b) with the Documents section's `#actions` Add button in `ItemDetail.vue` (`size="x-small"`, `IconPlus`); `useDrawerCollapse` (Task 7a) for the collapse of the `tickets` section, the Add button calling `expand('tickets')` before it opens the modal, with the progress line, bar and list in one region `Block` (`id="drawer-section-tickets"`, `data-section="tickets"`, `v-show`); `PlanningEpic.vue` for the progress line and the `ProgressBar` (`color="success"`, `aria-hidden="true"`); `List.vue` and `EmptyMessage.vue`. A new component is needed because no section lists a ticket's children.
  - Tier and composition: molecule (`SectionHeader`, `Button`, `ProgressBar`, `List`, `EmptyMessage`, `EpicTicketRow`); no native element where a container exists; any `Flex` that replaces markup passes `gap="none"`.
  - Classes: `epic-tickets-line`, `epic-tickets-progress`; `grep -rn "epic-ticket" web/src` finds nothing today.
  - Events and docs: no emits; JSDoc on `epic` and `writable`.
  - Icons: `web/src/components/icons/IconPlus.vue`. Layers: web only.
  - Tests: `web/tests/EpicTickets.test.js` (new), `peripheral`.
- Create: `web/src/components/ticket/EpicTicketRow.vue`: one row, a button.
  - Props: `ticket` (Object) and `tabbable` (Boolean), the shape of `PlanningEpic.vue`'s `epic` and `tabbable`; no factory props.
  - Reuse: `PlanningEpic.vue` (an unstyled `Button` as the row's one focus target with `:tabindex="tabbable ? 0 : -1"` and a `data-` attribute for the keys), `TypeGlyph.vue`, `StatusDot.vue` with `useBoard().columnDot` and `columnTitle`.
  - Tier and composition: molecule. Classes: `epic-ticket-row-button`, `epic-ticket-row-code`, `epic-ticket-row-title`, `epic-ticket-row-column`, `epic-ticket-row-points`.
  - Events and docs: `@type {(e: 'open', code: string) => void}` on `defineEmits(['open'])`. Icons: none. Tests: the section's feature test, `peripheral`.
- Modify: `web/src/components/ticket/ItemDetail.vue` (the `#footer` slot, `<script setup>`): a `Block tag="section" class="item-detail-section"` holding `EpicTickets` after the Links block and before the Documents block, `v-if="shown.type === 'epic'"`, with `:writable="canWrite"`; the Documents and Comments sections take the collapsible `SectionHeader` (Task 7b) with their content in a region `Block` (`id="drawer-section-documents"` and `"drawer-section-comments"`, `data-section`, `v-show`), the Comments region holding the comments and `CliHint`; a script function `addDocument` expands Documents and then calls `openDocument(shown, writes)`.
  - Reuse: the Links and Documents blocks beside it; `usePlanningCollapse.js` is the pattern for the state, through `useDrawerCollapse` (`isCollapsed`, `toggle`, `expand`).
  - Tier and composition: container; `Block` for each region, no native element added. Classes: none added (the existing `item-detail-section`). Props and events: none added. Icons: none. Shared defaults: `ItemDetail.vue` is the only caller that spells out the Documents and Comments headings; `SectionHeader`'s two new props are required, so every caller is updated in Tasks 7b and 9. Layers: web only.
  - Tests: `peripheral`, covered by the User Testing Guide steps 12 and 13.
- Modify: `web/src/composables/useTicketActions.js` (`items`, `run`): "New ticket in this epic" first, for an epic with write access and a write store; `run('newTicket')` calls `useDrawerCollapse().expand('tickets')` before the modal opens. Reuse: the `COPY_ITEMS` and `WRITE_ITEMS` shape (`key`, `label`, `glyph`); `expand` of Task 7a. Tests: `web/tests/useTicketActions.test.js` (extend; mocks `useNewTicketModal` and `useDrawerCollapse`), `core`.
- Modify: `web/src/components/ticket/TicketMenu.vue` (`#lead`): `IconPlus` for the `plus` glyph. Reuse: the other `v-if="item.glyph === ..."` lines. Tests: `peripheral`.
- Modify: `web/src/composables/useDrawerShortcuts.js` (`actions`, `onKey`) and `web/src/composables/useShortcutTable.js` (the `drawer` group): the Shift+C row and its action.
  - Reuse: the `Shift+E` row (`key: 'E'`, `write: true`) and `matches` (a lettered row with an uppercase key needs Shift down); the Keyboard shortcuts modal lists rows from `visibleGroups`, so it needs no change.
  - Shared defaults: `onKey` calls `e.preventDefault()` before the action; it changes to run the action first and prevent only when the action does not return `false`, because the new action declines for a ticket that is not an epic. The action calls `useDrawerCollapse().expand('tickets')` before it opens the modal. Every other action returns `undefined` or a promise, so the default is prevented as before. Plain `c` (`useShortcuts.js` `newTicket`, group `board`) is unchanged and `matches` keeps `c` and `C` apart.
  - Tests: `web/tests/useDrawerShortcuts.test.js` (extend; mocks `useNewTicketModal`), `web/tests/useShortcutTable.test.js` (extend), `core`.
- Test: `web/tests/useShortcutsGo.test.js` is unchanged and stays green: it proves plain `c` still opens New ticket.
- Create: `web/src/composables/useDrawerCollapse.js`: which drawer sections the viewer has collapsed, kept in this browser.
  - Reuse: `web/src/composables/usePlanningCollapse.js` (`readAll`, `save`, `wire`, the module-level `choices` and the detached `effectScope`) is mirrored with the sprints and the Closed toggle left out. A new unit is needed because that composable keys its choices by Planning group and removes groups the sprints no longer list.
  - Composable state: module-level `choices` (`reactive`), the watchers created once in a detached `effectScope`; no timer or listener, so no `onScopeDispose`.
  - Storage: the key `drawerCollapsed: 'diskette.drawer.collapsed'` joins `PREFERENCES` in `web/src/preferences.js` after `drawerDocument`, with a comment; the value is `{ [project folder]: { [section]: boolean } }`; restoring keeps the default (expanded) for a value that cannot be parsed, a section the drawer does not have and a value that is not a boolean.
  - Events and docs: `@param` and `@returns` on the composable. Icons and props: none. Layers: web only.
  - Tests: `web/tests/useDrawerCollapse.test.js` (new, in the shape of `web/tests/usePlanningCollapse.test.js`), `core`.
- Modify: `web/src/preferences.js` (`PREFERENCES`): `drawerCollapsed`. Reuse: the `planningCollapsed` entry beside it. Tests: covered by `useDrawerCollapse.test.js`, `peripheral`.
- Modify: `web/src/components/ticket/SectionHeader.vue`: the title, the chevron and the count become one `Button` with `aria-expanded` and `aria-controls`.
  - Props: `collapsed` (Boolean) and `controls` (String, required), as `PlanningGroupHeader.vue` declares them; the existing `title` and `count` stay; none comes from a factory in `web/src/props/`.
  - Reuse: `PlanningGroupHeader.vue` (the chevron `IconChevronDown`, `[aria-expanded='true'] svg { transform: none }`, the `rotate(-90deg)` and `transition: transform var(--dur) var(--ease)`); `Button` with `unstyled` as `OutlineRail.vue` and `PlanningEpic.vue` use it. The mockup's `.section-toggle` rules (`position: relative; margin-left: -20px; padding-left: 20px`, the chevron absolute at `left: 3px`, and the 760 px rule at `-18px` and `2px`) give the gutter chevron.
  - Tier and composition: molecule (`Flex tag="h5"`, `Button`, `IconChevronDown`); the heading stays `h5`; the `#actions` slot stays beside the button so the Add button is not inside it; any `Flex` added that replaces markup passes `gap="none"`.
  - Classes: `section-header-toggle`, `section-header-chevron`; `grep -rn "section-header-toggle" web/src` and `grep -rn "section-header-chevron" web/src` find nothing today.
  - Events and docs: `@type {(e: 'toggle') => void}` on `defineEmits(['toggle'])`, a JSDoc comment on `collapsed` and `controls`.
  - Icons: `web/src/components/icons/IconChevronDown.vue` exists. Shared defaults: callers are `TicketLinks.vue`, `ItemDetail.vue` (Documents, Comments) and `EpicTickets.vue`, each updated to pass `collapsed` and `controls`; the heading's `margin: 0 0 10px` and the 760 px `:slotted(*)` min-height are unchanged. Layers: web only.
  - Tests: `web/tests/SectionHeader.test.js` (new, in the style of `web/tests/PlanningEpics.test.js`), `peripheral`.
- Modify: `web/src/components/ticket/TicketLinks.vue` (`<script setup>`, the heading and the body): the Links content in a region `Block` (`id="drawer-section-links"`, `data-section="links"`, `v-show`), the heading passing `collapsed` and `controls`, and the Add button's `onAdd` replacing `toggleForm`: when Links is collapsed it calls `expand('links')` and `begin()` unless the form is already open, otherwise `toggleForm()`.
  - Reuse: `useLinkPicker` (`begin`, `toggle`, `isOpen`), which already returns `begin`; `useDrawerCollapse`. Tier: molecule, no native element added; classes: none added; props and events: unchanged; Layers: web only. Tests: `peripheral`, covered by User Testing Guide step 12.
- Modify: `web/src/composables/useOutline.js` (`closed`, `track`, `go`, JSDoc): a heading inside a collapsed `[data-section]` counts as closed for `track`, and `go` calls `useDrawerCollapse().expand(section)` for it before the existing frame wait.
  - Reuse: the `closed(h)` and `go(n)` handling of a closed `details`, which already opens the document before it scrolls; `DocumentDrawer.vue` also calls `useOutline`, and a heading there has no `[data-section]` ancestor, so it behaves as before. A hidden region is updated by Vue's flush, which runs before the `requestAnimationFrame` that `go` waits for.
  - Composable state: unchanged; `useDrawerCollapse` is module-level state, read at call time. Storage: none. Layers: web only.
  - Tests: `web/tests/useOutline.test.js` (extend), `core`.
- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue` (the template and its header comment): the epic crumb, the sprint crumb and their two separators render only while `isEpic` is false.
  - Reuse: `isEpic` from `useTicketBreadcrumbs` (`web/src/composables/useTicketBreadcrumbs.js`), which the component already destructures; the server rules that make the crumbs meaningless for an epic are `sprintRule` in `internal/domain/sprints.go` and `checkParent` in `internal/domain/validate.go`.
  - Tier and composition: molecule, no element added; classes: none added; props and events: unchanged. Shared defaults: `ItemDetail.vue` is the only caller; Shift+E and S call `crumbs.open` (`useDrawerShortcuts.js`), which does nothing for an epic because `open` in `useTicketBreadcrumbs.js` returns when its chip is not mounted. Layers: web only.
  - Tests: `web/tests/TicketBreadcrumbs.test.js` (new, in the style of `web/tests/PlanningEpics.test.js`, with the `useBoard`, `useSprints` and router mocks of `web/tests/useTicketBreadcrumbs.test.js`), `peripheral`.

## Traceability

US-1 is an `exists` story (the Planning page's Epics card and the drawer already open an epic) and gets no row; Task 10 checks it in the browser.

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-2 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-31, AC-35, AC-36 | VP-1, VP-2, VP-8 | Tasks 6, 9; `useEpicTickets.test.js`, `EpicTickets.test.js`; User Testing Guide steps 2, 9 |
| US-3 | AC-3, AC-6, AC-7, AC-36 | VP-2 | Tasks 6, 9; `useEpicTickets.test.js`, `EpicTickets.test.js`; User Testing Guide step 3 |
| US-4 | AC-8 | VP-3 | Task 9; `EpicTickets.test.js`; User Testing Guide step 4 |
| US-5 | AC-9, AC-10, AC-11, AC-12 | VP-4 | Tasks 6, 9; `useEpicTickets.test.js`; User Testing Guide step 5 |
| US-6 | AC-13 to AC-21, AC-34, AC-40 | VP-5, VP-6, VP-10 | Tasks 3, 7, 7a, 8, 9; `useNewTicketModal.test.js`, `useTicketWrites.test.js`, `useTicketActions.test.js`, `useDrawerShortcuts.test.js`, `useShortcutTable.test.js`, `EpicTickets.test.js`; User Testing Guide step 6 |
| US-7 | AC-17, AC-22, AC-23, AC-24, AC-25 | VP-5, VP-7 | Tasks 2, 3, 5; `useFieldMenus.test.js`, `useNewTicketModal.test.js`; User Testing Guide step 7 |
| US-8 | AC-26, AC-27, AC-28, AC-29 | VP-7 | Task 1; `writes_test.go`; User Testing Guide step 8 |
| US-9 | AC-30, AC-34, AC-44 | VP-5, VP-8, VP-10 | Tasks 7b, 8, 9; `useTicketActions.test.js`, `useDrawerShortcuts.test.js`, `EpicTickets.test.js`; User Testing Guide step 10 |
| US-10 | AC-32 | VP-9 | Task 6 (a reload updates the rows), Task 10; `useEpicTickets.test.js`; User Testing Guide step 11 |
| US-11 | AC-33, AC-36, AC-47 | VP-8, VP-10 | Tasks 7b, 9, 10; User Testing Guide steps 9, 13 |
| US-12 | AC-36 to AC-44, AC-47 | VP-1, VP-10 | Tasks 7a, 7b, 8, 9; `useDrawerCollapse.test.js`, `SectionHeader.test.js`, `useOutline.test.js`, `useDrawerShortcuts.test.js`, `useTicketActions.test.js`, `EpicTickets.test.js`; User Testing Guide steps 12, 13, 15 |
| US-13 | AC-45, AC-46 | VP-11 | Task 7c; `TicketBreadcrumbs.test.js`; User Testing Guide step 14 |

## Confidence notes

- The epic's rows are `progressOf(code).tickets` (the board's `ordered`, hidden columns left out), so the open and done groups keep the board's order by filtering that list twice. High confidence: `web/src/composables/useEpicProgress.js`.
- AC-12 (focus where J and K leave it) holds by existing code: opening a ticket changes `props.code`, and the `watch` in `useTicketPanel.js` focuses the close button after the load. Task 10 confirms it for a row. High confidence.
- AC-20 (focus returns to the opener) holds for the Add button and Shift+C by `useOverlay`. For the menu item, `DropMenu` runs `onPick` and then `close(true)`, which focuses the More actions button; the modal opened inside `onPick` would record the menu item, which is removed by then. `run('newTicket')` therefore opens the modal after `await nextTick()`, when the More actions button has focus. High confidence from `web/src/composables/useDropMenu.js` `pick`; Task 10 confirms.
- The list is named by `aria-label="Tickets"`, the text of its heading, because `SectionHeader`'s `h5` also holds the count and the Add button, which `aria-labelledby` would read into the name. The spec's "named by its heading" holds.
- Both Create paths announce through `useAnnounce` and the toast. The toast region is `role="status"`, so a screen reader may read the text twice; the spec asks for both. Low impact.
- An epic in a hidden column can still open in the drawer. Its code is then missing from the modal's Epic items, so `menus.parent` adds the fixed code as a checked item, and the field reads the code instead of an empty box.
- A collapsed region is hidden with `v-show` (an inline `display: none`), not the `hidden` attribute, because a region built from `Flex` carries `display: flex` that the attribute would not beat. The headings in a hidden region stay in the DOM, so the outline still lists them; `useOutline` asks `useDrawerCollapse` about the region's `data-section` and does not read layout. Task 10 confirms that a collapsed region takes no height.
- Collapsing Links while the Add link form is open leaves the form's state in place and shows it again on expand; `useLinkPicker` resets it only when the ticket changes. The design does not say whether a collapse should cancel the form, so this plan keeps the state.
- `SectionHeader` keeps the Add button in `#actions` beside the toggle inside the `h5`, as today, so the heading's accessible name still reads the Add button text. This is the current heading's behavior.
- The state is read from storage once the project folder is known (`meta.value.dir`), the moment `usePlanningCollapse.js` restores its groups; a toggle made before that is kept and the saved choice for that section is dropped.
- Untested while planning: no code in this plan was run; each task's tests are the check. The `hint` text of the Go refusals (`did you mean ...`) is not asserted, since the hint depends on `fail.Suggest`'s edit distance.

---

## Phase 1: The API takes `parent` and the New ticket modal gets its Epic field

This slice ships on its own: a client of the API can file a ticket under an epic, and the board's New ticket modal can too, with no drawer change. It is tested by Go tests and by the modal composable's unit tests.

### Task 1: `POST /api/v1/tickets` accepts `parent`

**Kind:** core (a business rule at the API boundary)
**Breaking cases:** `"parent":""` must create a ticket with no parent (targets an empty string treated as a parent that does not exist); a request with `"type":"epic"` and a parent that does not exist must answer "an epic cannot have a parent", the type refusal winning over the existence check (targets the order of the checks); a parent that is a feature must name its type in the refusal (targets a message that says only "does not exist").

**Files:**

- Modify: `internal/httpserver/writes.go` (`createRequest`, `create`)
- Modify: `web/src/api/tickets.js` (`createTicket` JSDoc)
- Test: `internal/httpserver/writes_test.go`

**Interfaces:**

- Consumes: `domain.NewTicket{ Title, Type, Priority, Assignee, Due, Parent, Sprint, Column, Body string; Points *int; Labels []string }` and `(*domain.Service).Create(in NewTicket) (api.Ticket, error)`; the test helpers `twins(t) (*domain.Service, *httpserver.Server, string, string)`, `request(h, from, method, target, body) *httptest.ResponseRecorder`, `files(t, dir) map[string]string`, `unstamped(t, data) any`, `decode(t, data) any`, the constant `local`.
- Produces: `createRequest` with `Parent string \`json:"parent"\``; `POST /api/v1/tickets` with `{"title":"Cart totals","parent":"ABC-0001"}` answers 201 with `"parent":"ABC-0001"`.

- [x] **Step 1: Write the test** `TestACreateTakesAParentEpic` in `internal/httpserver/writes_test.go`, shaped like `TestWritesChangeTheFilesAsTheCLIDoes` (`svc, h, served, here := twins(t)`): create the epic through the API (`{"title":"Checkout","type":"epic"}`, 201, code `ABC-0001`) and through the CLI (`cli.Execute([]string{"new", "Checkout", "--type", "epic", "--json"}, ...)`); POST `{"title":"Cart totals","parent":"ABC-0001"}` and run `new "Cart totals" --parent ABC-0001 --json`; assert 201, that the answer's `parent` is `ABC-0001`, that `unstamped` bodies are `reflect.DeepEqual` and that `files(t, served)` equals `files(t, here)`. Then, against `h` only, with `files(t, served)` taken before and compared after each (a refusal creates nothing): `{"title":"A","parent":"ABC-0099"}` answers 422 with message `parent ABC-0099 does not exist`; `{"title":"A","parent":"ABC-0002"}` answers 422 with message `ABC-0002 is a feature, and only an epic can be a parent`; `{"title":"E","type":"epic","parent":"ABC-0001"}` and `{"title":"E","type":"epic","parent":"ABC-0099"}` each answer 422 with message `an epic cannot have a parent`; `{"title":"B","parent":""}` answers 201 with no `parent` key set. Read the message with `decode(t, w.Body.Bytes())` into `map[string]any` and its `error` map.
- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette && go test ./internal/httpserver -run TestACreateTakesAParentEpic -count=1` → FAIL on the assertion that the create with a parent answers 201 (it answers 400, `unknown field "parent"`). Failure seen: `TestACreateTakesAParentEpic`: the status assertion on the first create with `parent`.
- [x] **Step 3: Implement.** In `internal/httpserver/writes.go` add `Parent string \`json:"parent"\`` to `createRequest` after `Assignee`, and `Parent: in.Parent` to the `domain.NewTicket` in `create`; extend the doc comment of `create` ("... as diskette new does, with the parent epic the request names, in the column ...") so the route's documentation names `parent`. In `web/src/api/tickets.js` add `parent?: string` to the `fields` type of `createTicket`'s JSDoc.
- [x] **Step 4: Run it, watch it pass.** Same command → PASS; `go test ./internal/... -count=1` → pass; `gofmt -l internal` prints nothing.
- [x] **Step 5: Commit** `git add internal/httpserver/writes.go internal/httpserver/writes_test.go web/src/api/tickets.js && git commit -m "feat: accept a parent epic when the API creates a ticket"`.

### Task 2: The epic menu's items come from `useFieldMenus`

**Kind:** core (the items every epic choice is made from)
**Breaking cases:** the ticket's own code must be left out when `except` is given (targets an epic offering itself as its parent); a `current` that matches no epic must leave every item unchecked and not throw (targets a lookup that assumes a match); a project with no epic must give only "No epic" (targets an empty list).

**Files:**

- Modify: `web/src/composables/useFieldMenus.js`, `web/src/composables/useTicketBreadcrumbs.js`
- Test: `web/tests/useFieldMenus.test.js`, `web/tests/useTicketBreadcrumbs.test.js` (unchanged, must stay green)

**Interfaces:**

- Consumes: `mark(items, current)` in `useFieldMenus.js`; `useBoard().tickets: Ref<Ticket[]>` where a ticket has `code`, `title`, `type`.
- Produces:

```js
useFieldMenus() -> {
  epicItems: (tickets: Ticket[], current: string, except?: string) => MenuItem[],
  // the tickets of type 'epic' whose code is not `except`, as { key: code, label: `${code} ${title}` } in the order given,
  // then { key: '', label: 'No epic' }; the item whose key is `current` has checked: true
  ...
}
```

- [x] **Step 1: Write the tests** in `web/tests/useFieldMenus.test.js`: `lists the epics, then No epic, and marks the current one` (`epicItems([epic E-1 'Checkout', task T-1, epic E-2 'Search'], 'E-2')` → keys `['E-1','E-2','']`, labels `['E-1 Checkout','E-2 Search','No epic']`, checked `['E-2']`); `leaves out the ticket named by except` (`epicItems(tickets, '', 'E-1')` has no `E-1`); `marks No epic when there is no current epic` (checked `['']`); `lists only No epic for a project with no epic` and `marks nothing for a current epic it does not list` (`epicItems(tickets, 'E-9')` → checked `[]`).
- [x] **Step 2: Run them, watch them fail.** First add `epicItems: () => []` to the returned object so the failure is the assertion; `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useFieldMenus.test.js` → FAIL on each new `keys` and `checked` assertion.
- [x] **Step 3: Implement `epicItems`** in `useFieldMenus.js` beside `sprintItems`: the code now inline in `useTicketBreadcrumbs.js`'s `menus.epic` (filter `x.type === 'epic' && x.code !== except`, map to `{ key, label }`, append `{ key: '', label: 'No epic' }`, `mark(..., current)`), with its JSDoc entry in `@returns`. In `useTicketBreadcrumbs.js` replace the `mark([...], t.parent || '')` call with `epicItems(tickets.value, t.parent || '', t.code)`, take `epicItems` from `useFieldMenus()` and remove the `mark` import.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/useFieldMenus.test.js tests/useTicketBreadcrumbs.test.js` → PASS; `npx eslint src/composables/useFieldMenus.js src/composables/useTicketBreadcrumbs.js tests/useFieldMenus.test.js --max-warnings 0 && npx prettier --check src/composables tests` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/useFieldMenus.js web/src/composables/useTicketBreadcrumbs.js web/tests/useFieldMenus.test.js && git commit -m "refactor: build the epic menu items in useFieldMenus"`.

### Task 3: The New ticket modal's `parent` field

**Kind:** core (what a ticket is filed with, and when a field is disabled)
**Breaking cases:** `open('', { parent: 'E-1' })` followed by `open('')` must leave the Epic field open and at "No epic" (targets a fixed list that outlives its open); picking the Epic type while an epic is chosen must clear `parent`, so the request never holds both (targets a form that keeps a hidden value); a fixed `parent` that is missing from the board's epics (an epic in a hidden column) must still read its code in the field (targets an empty trigger for a value with no menu item).

**Files:**

- Modify: `web/src/composables/useNewTicketModal.js` (`blank`, `menus`, `pick`, `isDisabled`, `submit`, JSDoc)
- Test: `web/tests/useNewTicketModal.test.js`

**Interfaces:**

- Consumes: `useFieldMenus().epicItems(tickets, current, except?) -> MenuItem[]` (Task 2); `useBoard() -> { columns, tickets }`; the module state `fixed: Ref<string[]>`, `form: Ref<object>`; `open(name, preset = {})` which sets `fixed` to the preset's keys.
- Produces:

```js
useNewTicketModal() -> {
  form: Ref<{ title, type, priority, assignee, points, sprint, parent: string }>,
  menus: ComputedRef<{ type, priority, lane, assignee, sprint, parent: MenuItem[] }>,
  // menus.parent: epicItems(tickets, form.parent), plus { key: form.parent, label: form.parent, checked: true } first when form.parent is set and no epic has that code
  // menus.type: the Epic item has disabled: true while fixed includes 'sprint' or 'parent'
  // isDisabled('parent'): form.type === 'epic' or fixed includes 'parent'
  // pick('type', 'epic') clears form.parent as well as form.sprint
  // open(name, preset?: { type?, priority?, assignee?, points?, sprint?, parent?: string }) -> void
  ...
}
```

The create request fields gain `parent` only when `form.parent` is set: `if (f.parent) fields.parent = f.parent`.

- [x] **Step 1: Write the tests** in `web/tests/useNewTicketModal.test.js`, changing the `@/composables/useBoard.js` mock to `useBoard: () => ({ columns: ref([]), tickets: ref(board.tickets) })` with a hoisted `board.tickets` of two epics (`E-1 Checkout`, `E-2 Search`) and a task: `starts the Epic field at No epic` (`open('')` → `form.value.parent` is `''`, `chosen('parent')` is `No epic`); `lists No epic and the board's epics` (`menus.value.parent` keys `['E-1','E-2','']`); `fixes the Epic field to the preset epic until the next open` (`open('', { parent: 'E-1' })` → `isDisabled('parent')` true, `chosen('parent')` is `E-1 Checkout`; `open('')` → `isDisabled('parent')` false, `chosen('parent')` is `No epic`); `disables the Epic field while the type is Epic and clears the parent when Epic is picked` (`pick('parent','E-1'); pick('type','epic')` → `form.value.parent` is `''` and `isDisabled('parent')` true); `reads a fixed epic that the menu does not list` (`open('', { parent: 'E-9' })` → `chosen('parent')` is `E-9`); `disables the Epic item of the Type menu while the Epic field is fixed` (`menus.value.type.find(i => i.key === 'epic').disabled` true after `open('', { parent: 'E-1' })`, undefined after `open('')`); `sends the chosen epic as parent` (`form.parent = 'E-2'`, a title, `submit()` → `create` called with an object containing `parent: 'E-2'`) and `sends no parent key when no epic is chosen` (`'parent' in create.mock.calls.at(-1)[0]` is false).
- [x] **Step 2: Run them, watch them fail.** First add `parent: ''` to `blank()` and `parent: []` to `menus` as stubs so the failures are assertions: `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useNewTicketModal.test.js` → FAIL on the keys, `chosen`, `isDisabled` and `disabled` assertions of the new tests.
- [x] **Step 3: Implement** in `useNewTicketModal.js`: `blank()` gains `parent: ''`; `menus.parent` is `epicItems(tickets.value, form.value.parent)` with the fixed-but-unlisted epic prepended as described; `menus.type` disables the Epic item when `fixed.value.includes('sprint') || fixed.value.includes('parent')`; `isDisabled` adds `(field === 'parent' && form.value.type === 'epic')`; `pick` clears `parent` with `sprint` when the type becomes `epic`; `submit` adds `if (f.parent) fields.parent = f.parent`. Take `tickets` from `useBoard()` and `epicItems` from `useFieldMenus()`. Update the JSDoc `@returns` for the form, the `parent` menu, the disabled Epic item, the `parent` preset and `isDisabled`.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/useNewTicketModal.test.js tests/useSharedWatchers.test.js tests/usePlanningNewTicket.test.js tests/useShortcutsGo.test.js` → PASS (the last three use the composable and must still hold); `npx eslint src/composables/useNewTicketModal.js tests/useNewTicketModal.test.js --max-warnings 0 && npx prettier --check src/composables tests` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/useNewTicketModal.js web/tests/useNewTicketModal.test.js && git commit -m "feat: add an Epic field to the New ticket form that a preset can fix"`.

### Task 4: Removed

The approved design (`progress/design.md`) and the approved mockup cover the component shapes, as the project's CLAUDE.md says under Approvals, so no separate approval runs. Tasks 5 and 9 build to the mockup.

### Task 5: The Epic field in the modal's template

**Kind:** peripheral (wiring one more row into an existing template)
**Breaking cases:** at 390 px the Epic field must fit the modal with no sideways scroll, with a long epic title ellipsed in the trigger (targets a long `${code} ${title}` label widening the modal); the field must read at full contrast and be skipped by Tab while fixed (targets a disabled style that fades the text).

**Files:**

- Modify: `web/src/components/board/NewTicketModal.vue` (`rows`)

**Interfaces:**

- Consumes: `useNewTicketModal() -> { menus, chosen, pick, isDisabled }` with the `parent` field (Task 3); the existing `rows` array of `{ field, label }`.
- Produces: the row `[{ field: 'parent', label: 'Epic' }]` after the Sprint row, drawn by the existing `v-for`, with its label `Epic`, its `DropMenu` and its `SelectButton` through the field's keys (`nt-parent`, `nt-parent-value`).

- [x] **Step 1: Add the row** to `rows` after `[{ field: 'points' }, { field: 'sprint', label: 'Sprint' }]`, as the approved shape and mockup draw it. The `v-for` template needs no other change: its `SelectButton` already takes `:disabled="isDisabled(s.field)"`.
- [x] **Step 2: Run the unit suite and lint.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useNewTicketModal.test.js && npx eslint src/components/board/NewTicketModal.vue --max-warnings 0 && npx prettier --check src/components/board` → pass. Covered by: User Testing Guide steps 6 and 7.
- [x] **Step 3: Commit** `git add web/src/components/board/NewTicketModal.vue && git commit -m "feat: show an Epic field in the New ticket modal"`.

### Testing

- [x] **Unit** · `useFieldMenus.test.js` (`epicItems`), `useNewTicketModal.test.js` (the `parent` field, its disabled states, the Type menu's disabled Epic item, the request), `useTicketBreadcrumbs.test.js` (unchanged items).
- [x] **Feature** · `internal/httpserver/writes_test.go` `TestACreateTakesAParentEpic` (valid parent equals the CLI's files, unknown parent, a feature as parent, an epic with a parent, an empty parent).
- [x] **Verification** · Spec VP-7 holds for the API and the modal's Epic field (tick after Task 10 checks it in the browser); `go test ./internal/... -count=1` and `npx vitest run` pass. AC-22 to AC-29 pass: Epic field lists No epic and the epics, disabled for Type Epic and while fixed, created tickets hold `parent` (ABC-0014, ABC-0015), the three refusals match `diskette new --parent`, Go and web suites green.

##### Manual *(covers VP-7)*

1. Build and serve the scratch project as in the User Testing Guide Setup, then run User Testing Guide steps 7 and 8. Cleanup is the guide's Cleanup.

---

## Phase 2: The Tickets section and the ways to add to an epic

This slice ships the drawer's Tickets section and the three ways to file a ticket into the epic. It depends on Phase 1's `parent` field. Its logic is unit tested; its layout is checked in the browser in Phase 3.

### Task 6: `useEpicTickets.js`, the rows, the progress line and the keys

**Kind:** core (ordering, counts and keyboard rules)
**Breaking cases:** a done ticket whose rank is between two open tickets must still come after both, with each group in rank order (targets sorting by rank alone); `1 of 1 ticket done, 1 of 1 point` and `0 of 0 tickets done, 0 of 0 points` must use the singular only for 1 (targets a plural rule that treats 0 and 1 alike); a row that was last focused and then leaves the list (moved to a hidden column) must hand the Tab stop back to the first row (targets a Tab stop on a row that no longer exists).

**Files:**

- Create: `web/src/composables/useEpicTickets.js`
- Test: `web/tests/useEpicTickets.test.js`

**Interfaces:**

- Consumes: `useEpicProgress().progressOf(code: string) -> { tickets: Ticket[], done: number, total: number, donePoints: number, totalPoints: number, percent: number }`; `useBoard().isResolved(column: string) -> boolean`; `useFormat().count(n: number, noun: string) -> string`.
- Produces:

```js
useEpicTickets(code: () => string) -> {
  rows: ComputedRef<Ticket[]>,          // the epic's tickets, the open ones then the done ones, each group in the board's order
  total: ComputedRef<number>,
  line: ComputedRef<string>,            // `${done} of ${count(total,'ticket')} done, ${donePoints} of ${count(totalPoints,'point')}`
  percent: ComputedRef<number>,
  isDone: (ticket: Ticket) => boolean,
  isTabbable: (code: string) => boolean,  // the last focused row while it is listed, else the first row
  onFocusin: (e: FocusEvent) => void,     // remembers the row whose [data-epic-ticket] contains e.target
  onKeydown: (e: KeyboardEvent) => void,  // ArrowDown, ArrowUp, Home, End on a [data-epic-ticket] element, stopping at the ends
}
```

The markup contract for the keys: the list element has `data-epic-ticket-list`, and each row's focus target is an element with `data-epic-ticket="<code>"`.

- [x] **Step 1: Write the tests** in `web/tests/useEpicTickets.test.js`, loading fresh modules as `web/tests/useEpicProgress.test.js` does (`vi.resetModules()`, `useMeta().meta.value` with columns `todo`, `done` resolved and `archived` resolved and hidden, `useBoard().tickets.value`): `lists the open tickets, then the done ones, each in planning order` (ranks interleaved open, done, open, done); `counts only the epic's own tickets and leaves out a hidden column`; `reads the progress line with the epic's own numbers` (4 of 7 tickets done, 13 of 29 points from a built set); `uses the singular for 1 and the plural for 0` (`1 of 1 ticket done, 1 of 1 point`; `0 of 0 tickets done, 0 of 0 points`); `counts a ticket with no points as 0`; `follows a reload of the board and a change of the epic's code` (assign `useBoard().tickets.value` again and change a `ref` the code getter reads; `rows` and `line` follow); `takes Tab on the first row until another is focused, then on that row` and `hands Tab back to the first row when the focused row leaves the list`; keys on a built list (`ul[data-epic-ticket-list]` of `button[data-epic-ticket]`): `moves with Down, Up, Home and End and stops at the ends`, `leaves Enter, Space and Tab to the button` (not prevented), `ignores a move key held with Ctrl, Meta, Alt or Shift`.
- [x] **Step 2: Run them, watch them fail.** Write `useEpicTickets.js` first as a stub returning `rows: computed(() => [])`, `line: computed(() => '')`, `total: computed(() => 0)`, `percent: computed(() => 0)`, `isDone: () => false`, `isTabbable: () => false` and no-op handlers; `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useEpicTickets.test.js` → FAIL on each assertion.
- [x] **Step 3: Implement.** `rows` is a computed that calls `progressOf(code())` and returns `[...tickets.filter(t => !isResolved(t.column)), ...tickets.filter(t => isResolved(t.column))]`; `total`, `percent` come from the same call; `line` is the formula above. The keys mirror `usePlanningEpicsNavigation.js` (`stepIn`, `isTabbable`, `onFocusin`, `onKeydown`) with one list: `current` is a per-call `ref('')`, `isTabbable(code)` is true for `current` while `rows` lists it and otherwise for `rows[0]`, and `onKeydown` queries `[data-epic-ticket]` inside `e.target.closest('[data-epic-ticket-list]')`. JSDoc with `@param` and `@returns`.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS; `npx eslint src/composables/useEpicTickets.js tests/useEpicTickets.test.js --max-warnings 0 && npx prettier --check src/composables tests` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/useEpicTickets.js web/tests/useEpicTickets.test.js && git commit -m "feat: list an epic's tickets, open ones first, with a progress line and roving keys"`.

### Task 7: Create from the epic stays on the epic

**Kind:** core (what happens after a create, and a toast that names the real codes)
**Breaking cases:** a modal opened by the epic's preset while the drawer shows a different ticket must open the new ticket as today (targets a stay rule that tests only `fixed`); a modal whose Epic field was chosen by hand to the epic the drawer shows must open the new ticket as today (targets a stay rule that tests only the route); a refused create must close nothing and show no "added" toast (targets announcing before the result is known).

**Files:**

- Modify: `web/src/composables/useTicketWrites.js` (`create`), `web/src/composables/useNewTicketModal.js` (`submit`)
- Test: `web/tests/useTicketWrites.test.js`, `web/tests/useNewTicketModal.test.js`

**Interfaces:**

- Consumes: `createTicket(fields) -> Promise<Ticket>` (`web/src/api/tickets.js`); `useToast() -> { toasts, toast }`; `useAnnounce() -> { announce: (text: string) => Promise<void> }`; `useTicketRoute() -> { code: ComputedRef<string>, open }`; the module state `fixed`.
- Produces:

```js
useTicketWrites() -> {
  create: (fields: object, message?: (saved: Ticket) => string) => Promise<Ticket | null>,
  // the toast reads message(saved) when given, else `Created ${saved.code}`
  ...
}
```

`submit` in `useNewTicketModal.js`: with `stay = fixed.value.includes('parent') && !!f.parent && openCode.value === f.parent`, it calls `create(fields, stay ? (saved) => \`${saved.code} added to ${f.parent}\` : undefined)`; after a saved ticket it calls `close()` and then, when `stay`, `announce(\`${saved.code} added to ${f.parent}\`)`, else `openTicket(saved.code)` as today.

- [x] **Step 1: Write the tests.** `web/tests/useTicketWrites.test.js` (add `createTicket: vi.fn()` to its `@/api/tickets.js` mock): `toasts "Created" with the new code by default` (`createTicket` resolves a card `ABC-0101`; `useToast().toasts.value.at(-1).message` is `Created ABC-0101`); `toasts the message the caller builds` (`create(fields, (s) => \`${s.code} added to ABC-0094\`)` → `ABC-0101 added to ABC-0094`, and the card is appended to `useBoard().tickets.value`). `web/tests/useNewTicketModal.test.js` (hoist a `close` spy into the `useOverlay` mock and mock `@/composables/useAnnounce.js` with an `announce` spy; `route.params` is the open ticket): `stays on the epic after a create from its drawer` (`route.params = { code: 'E-1' }`, `open('', { parent: 'E-1' })`, a title, `create` resolves `{ code: 'DEV-0137' }`; `submit()` → `push` not called, `close` called, `announce` called with `DEV-0137 added to E-1`, and the second argument of `create` returns that text for `{ code: 'DEV-0137' }`); `opens the new ticket when the preset epic is not the open ticket` (`route.params = { code: 'E-2' }` → `push` called with `/board/DEV-0137`, `announce` not called, and `create`'s second argument is `undefined`); `opens the new ticket when the epic was chosen by hand` (`open('')`, `form.value.parent = 'E-1'`, route `E-1` → `push` called); `shows nothing and stays open when the create is refused` (`create` resolves `null` with the preset → `close`, `push` and `announce` not called).
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useTicketWrites.test.js tests/useNewTicketModal.test.js` → FAIL on the toast text, `announce` and `push` assertions (the unmodified code opens the new ticket and toasts `Created`).
- [x] **Step 3: Implement** the two changes as written in Interfaces. In `useTicketWrites.js`, `create(fields, message)` toasts `message ? message(saved) : \`Created ${saved.code}\``, and its JSDoc and the `@returns` of `useTicketWrites` name the argument. In `useNewTicketModal.js` take `code: openCode` from `useTicketRoute()` and `announce` from `useAnnounce()`; keep `isBusy` and the early returns as they are. Update the JSDoc of `useNewTicketModal` and `submit` to state the stay rule.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS; `npx vitest run` → pass; `npx eslint src/composables tests --max-warnings 0 && npx prettier --check src/composables tests` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/useTicketWrites.js web/src/composables/useNewTicketModal.js web/tests/useTicketWrites.test.js web/tests/useNewTicketModal.test.js && git commit -m "feat: keep the drawer on the epic after a ticket is added to it"`.

### Task 7a: `useDrawerCollapse.js`, the collapsed sections remembered (precedes Tasks 7b, 8 and 9)

**Kind:** core (a stored preference restored from untrusted storage, per project folder)
**Breaking cases:** a project folder whose stored value cannot be read (`{not json`, an array, a string) must leave every section expanded (targets a parse that throws or a value that is not an object); a stored `{ links: 'yes', stars: true }` must keep `links` expanded and drop `stars` (targets restoring a value of any type or a section the drawer does not have); a section collapsed for one ticket must still be collapsed after the drawer shows another ticket, because two callers read the same state (targets state created per call); a choice saved for `/work/a` must not appear for `/work/b` (targets one global entry); a storage that refuses the write must still collapse the section for the visit (targets a toggle that throws).

**Files:**

- Create: `web/src/composables/useDrawerCollapse.js`
- Modify: `web/src/preferences.js` (`PREFERENCES`)
- Test: `web/tests/useDrawerCollapse.test.js`

**Interfaces:**

- Consumes: `useMeta().meta: Ref<{ dir: string } | null>`; `PREFERENCES.drawerCollapsed`.
- Produces:

```js
useDrawerCollapse() -> {
  isCollapsed: (section: 'links' | 'tickets' | 'documents' | 'comments') => boolean,  // false until a choice is made
  toggle: (section: string) => void,
  expand: (section: string) => void,  // a collapsed section becomes expanded; an expanded one is left alone and nothing is written
}
```

The storage value under `PREFERENCES.drawerCollapsed` (`'diskette.drawer.collapsed'`) is `{ [meta.dir]: { [section]: boolean } }`. `isCollapsed` of an unknown section is `false`, and the restore keeps only the four known sections with a boolean value.

- [x] **Step 1: Write the tests** in `web/tests/useDrawerCollapse.test.js`, loading fresh modules as `web/tests/usePlanningCollapse.test.js` does (`vi.resetModules()`, `useMeta().meta.value = { dir, columns: [] }`, `await nextTick()`): `starts every section expanded`; `flips with a toggle and is saved for the folder` (`toggle('links')`, `toggle('comments')`, saved `{ '/work/a': { links: true, comments: true } }`, a second `toggle('links')` saves `links: false`); `expand opens a collapsed section and writes nothing for an expanded one` (a spy on `Storage.prototype.setItem` is not called by `expand('tickets')` on an expanded section); `comes back for the same folder and not for another` (saved `{ '/work/a': { tickets: true }, '/work/b': { links: true } }`); `keeps the choice for another ticket` (two `useDrawerCollapse()` calls share the state); `leaves every section expanded when the saved value is malformed` (`{not json`, `[]`, `"x"`, `null`); `drops a section the drawer does not have and a value that is not a boolean`; `still collapses when the storage refuses the write` (`Storage.prototype.setItem` throws).
- [x] **Step 2: Run them, watch them fail.** Write `useDrawerCollapse.js` first as a stub returning `isCollapsed: () => false` and no-op `toggle` and `expand`, and add `drawerCollapsed: 'diskette.drawer.collapsed'` to `PREFERENCES` after `drawerDocument` with the comment `// the drawer sections the viewer collapsed, by project folder`; `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useDrawerCollapse.test.js` → FAIL on each assertion.
- [x] **Step 3: Implement** by mirroring `usePlanningCollapse.js`: `choices` is a module-level `reactive({})`, `readAll` parses the whole storage value and returns `{}` for anything that is not a plain object, `save` writes `{ ...readAll(), [dir]: choices }` once the folder is known and the restore has run, and `wire` (run once in a detached `effectScope`) holds a watch on `meta.value?.dir` that restores the known sections with a boolean value, skipping a section the viewer has already chosen, and a deep watch on `choices` that saves. `isCollapsed` is `choices[section] ?? false`, `toggle` flips it, `expand` sets `false` only when it is `true`. A refused write is caught as `usePlanningCollapse.js` catches it. JSDoc with `@param` and `@returns`.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS; `npx eslint src/composables/useDrawerCollapse.js src/preferences.js tests/useDrawerCollapse.test.js --max-warnings 0 && npx prettier --check src tests` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/useDrawerCollapse.js web/src/preferences.js web/tests/useDrawerCollapse.test.js && git commit -m "feat: remember which drawer sections are collapsed per project folder"`.

### Task 7b: The collapsible `SectionHeader` and the Links, Documents and Comments sections (precedes Tasks 8 and 9)

**Kind:** peripheral (a heading, a region and wiring over the tested composable)
**Breaking cases:** collapse Links, open another ticket, and Links is still collapsed (targets state held per component); Add link on a collapsed Links expands it and shows the form, and does not close a form that was already open (targets `toggleForm` shutting the form the expand was meant to show); collapsing keeps the count live, so a comment added from the CLI while Comments is collapsed changes its count (targets a count read once); Space on the toggle must not scroll the drawer body and focus must stay on the button (targets a button re-created by the collapse); picking an outline heading inside collapsed Comments expands Comments and then scrolls to it (targets a scroll to a heading with no layout); at 390 px the chevron stays inside the body's left padding with the title in line with the rows and no sideways scroll (targets a negative margin wider than the padding); a collapsed region takes no height, so the heading keeps its 10 px margin and the next section follows it (targets a `display` rule that beats `v-show`).

**Files:**

- Modify: `web/src/components/ticket/SectionHeader.vue`, `web/src/components/ticket/TicketLinks.vue`, `web/src/components/ticket/ItemDetail.vue` (Documents, Comments), `web/src/composables/useOutline.js`
- Test: `web/tests/SectionHeader.test.js`, `web/tests/useOutline.test.js`

**Interfaces:**

- Consumes: `useDrawerCollapse() -> { isCollapsed, toggle, expand }` (Task 7a); `useLinkPicker(...) -> { isOpen, begin, toggle, ... }`; `useAddDocumentModal().open(ticket, writes)`.
- Produces: `<SectionHeader title count :collapsed :controls @toggle>` with the `#actions` slot unchanged; the region contract for every section, a `Block` with `id="drawer-section-<key>"`, `data-section="<key>"` and `v-show="!isCollapsed('<key>')"` for the keys `links`, `tickets`, `documents` and `comments`, whose id is the heading's `controls`; in `TicketLinks.vue` `onAdd: () => void` (`expand('links')` then `begin()` unless `isOpen`, when Links is collapsed; `toggleForm()` otherwise); in `ItemDetail.vue` `addDocument: () => void` (`expand('documents')`, then `openDocument(shown.value, writes.value)`); `useOutline().go(n)` calls `expand(section)` for a heading whose closest `[data-section]` is collapsed, and `track` treats such a heading as not in view.

- [x] **Step 1: Write the tests.** `web/tests/SectionHeader.test.js` (mount with `createApp` and `h`, happy-dom, fresh modules): `holds the chevron, the title and the count in one button` (one `button` with `aria-expanded="true"`, `aria-controls` equal to the prop, text `Links` and `3`, inside an `h5`); `reads collapsed as aria-expanded false` (`collapsed: true`); `sends toggle when the button is pressed` (click calls the handler once); `keeps the actions beside the button, not inside it` (a button in the `#actions` slot is not a descendant of the toggle button). `web/tests/useOutline.test.js` (extend): `expands the collapsed section that holds a picked heading` (a body with `<section data-section="comments"><div class="markdown"><h2>One</h2></div></section>`, `useDrawerCollapse().toggle('comments')`, `go(0)` → `isCollapsed('comments')` is false) and `does not expand a section for a heading outside one` (a heading with no `[data-section]` ancestor leaves `expand` uncalled).
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/SectionHeader.test.js tests/useOutline.test.js` → FAIL on the button, `aria-expanded` and `expand` assertions (the current heading has no button and `go` does not expand).
- [x] **Step 3: Implement.** In `SectionHeader.vue` add the props and the event as written in Interfaces; the title, `IconChevronDown` and the count become one `Button unstyled` (`:aria-expanded="!props.collapsed"`, `:aria-controls="props.controls"`, `@click="emit('toggle')"`), the `#actions` slot stays after it, and the CSS mirrors `PlanningGroupHeader.vue` for the turn and the mockup's `.section-toggle` for the gutter hang, with its 760 px rule. In `TicketLinks.vue` wrap the Links content in the region `Block`, pass `:collapsed="isCollapsed('links')"`, `controls="drawer-section-links"` and `@toggle="toggle('links')"`, and replace the Add button's `@click="toggleForm"` with `onAdd`. In `ItemDetail.vue` take `useDrawerCollapse()` in `<script setup>`, give the Documents and Comments headings the same three props, put the Documents list or empty message and the Comments list with `CliHint` in region `Block`s, and point the Add document button at `addDocument`. In `useOutline.js` add the section lookup and the two uses written in Interfaces, and update its JSDoc (`go` expands a collapsed section as well as a closed document).
- [x] **Step 4: Run the checks.** Same command → PASS; `npx vitest run && npm run lint && npm run lint:rules` → pass (`local/no-shared-class` passes with the new class names). Covered by: User Testing Guide steps 12 and 13.
- [x] **Step 5: Commit** `git add web/src/components/ticket/SectionHeader.vue web/src/components/ticket/TicketLinks.vue web/src/components/ticket/ItemDetail.vue web/src/composables/useOutline.js web/tests/SectionHeader.test.js web/tests/useOutline.test.js && git commit -m "feat: collapse the ticket drawer's sections from their headings"`.

### Task 7c: An epic's header shows no crumbs

**Kind:** peripheral (a template condition over the tested `isEpic`)
**Breaking cases:** an epic whose file holds a `sprint` (a hand edit) must show no sprint crumb (targets a crumb shown when `ticket.sprint` is set); a ticket with no epic and no sprint must still show "No epic" and "No sprint" (targets hiding the unset crumbs); the separators must go with the crumbs, so the header never starts with a chevron (targets a stray separator).

**Files:**

- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue`
- Test: `web/tests/TicketBreadcrumbs.test.js`

**Interfaces:**

- Consumes: `useTicketBreadcrumbs(ticket, writes, chips) -> { isEpic: ComputedRef<boolean>, ... }`, unchanged.
- Produces: the header of an epic as the type glyph, the code and the copy button inside `nav[aria-label="Ticket location"]`; the header of any other type unchanged.

- [x] **Step 1: Write the test** `web/tests/TicketBreadcrumbs.test.js` (mount with `createApp` and `h`, happy-dom, the `useBoard`, `useSprints` and router mocks of `web/tests/useTicketBreadcrumbs.test.js`): `shows only the glyph, the code and the copy button for an epic` (text is the code, a button named `Copy the ticket code`, no `No epic`, no `No sprint`, one `li` for the code and no separator); `shows no sprint crumb for an epic whose file holds a sprint` (`type: 'epic'`, `sprint: 'SPRINT-0004'`, the text has no `SPRINT-0004`); `keeps the epic and sprint crumbs for a ticket` (`type: 'feature'`, `parent: 'DEV-0017'`, `sprint: 'SPRINT-0004'`: both codes show before the ticket's own code); `keeps the unset crumbs for a ticket with no epic and no sprint` (`No epic` and `No sprint` show).
- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/TicketBreadcrumbs.test.js` → FAIL on the epic cases (the crumbs render for an epic today); the two ticket cases pass.
- [x] **Step 3: Implement.** In `TicketBreadcrumbs.vue` wrap the epic `li`, its separator, the sprint `li` and its separator in one `<template v-if="!isEpic">`, and rewrite the header comment, whose last sentence says an epic's crumbs are plain text, to say an epic's header shows only its code because an epic can be in no sprint and under no epic.
- [x] **Step 4: Run the checks.** Same command → PASS; `npx vitest run && npm run lint && npm run lint:rules` → pass. Covered by: User Testing Guide step 14.
- [x] **Step 5: Commit** `git add web/src/components/ticket/TicketBreadcrumbs.vue web/tests/TicketBreadcrumbs.test.js && git commit -m "feat: leave the epic and sprint crumbs out of an epic's drawer header"`.

### Task 8: Shift+C and "New ticket in this epic" in the more actions menu

**Kind:** core (a shortcut and a menu rule that gate on type and write access)
**Breaking cases:** Shift+C on a ticket that is not an epic must do nothing and must not prevent the key (targets an action that prevents the default before it decides); plain `c` in the drawer must not open the epic modal (targets `matches` ignoring Shift); the menu's item must open the modal after the menu has closed and focus is back on the More actions button (targets a modal opened while the menu item still has focus, so no opener is restored); Shift+C and the menu item on an epic whose Tickets section is collapsed must expand it before the modal opens (targets a created ticket joining a hidden list).

**Files:**

- Modify: `web/src/composables/useShortcutTable.js` (the `drawer` group), `web/src/composables/useDrawerShortcuts.js` (`actions`, `onKey`, JSDoc), `web/src/composables/useTicketActions.js` (`items`, `run`, JSDoc)
- Test: `web/tests/useShortcutTable.test.js`, `web/tests/useDrawerShortcuts.test.js`, `web/tests/useTicketActions.test.js`

**Interfaces:**

- Consumes: `useNewTicketModal().open(name: string, preset?: { parent?: string }) -> void`; `useDrawerCollapse().expand(section: string) -> void` (Task 7a); `findRow('drawer', e)`; `useMeta().canWrite`; a ticket with `code` and `type`.
- Produces: the drawer row `{ keys: ['Shift', 'C'], label: 'New ticket in this epic', key: 'C', action: 'newTicketInEpic', write: true }` placed before the `.` row; the action `newTicketInEpic: () => { const t = toValue(ticket); if (t.type !== 'epic') return false; expand('tickets'); open('', { parent: t.code }); }`; `onKey` becomes `if (actions[row.action](e.key) !== false) e.preventDefault();`; the menu item `{ key: 'newTicket', label: 'New ticket in this epic', glyph: 'plus' }` first in `items` when the ticket's `type` is `epic`, `canWrite` is true and `writes` is set; `run('newTicket')` is `async () => { await nextTick(); expand('tickets'); open('', { parent: t.code }); }`.

- [x] **Step 1: Write the tests.** `useShortcutTable.test.js`: `finds Shift+C as New ticket in this epic in the drawer and plain c as none` (`findRow('drawer', key('C', { shiftKey: true }))?.action` is `newTicketInEpic`, `findRow('drawer', key('c'))` is undefined, and `findRow('board', key('c'))?.action` is still `newTicket`); `lists the row for a writer only` (`visibleGroups(true)` drawer rows include `New ticket in this epic`, `visibleGroups(false)` do not); update the existing drawer-group row list assertion for the new row. `useDrawerShortcuts.test.js` (mock `@/composables/useNewTicketModal.js` with an `open` spy; the `deps.ticket` gains a `type`): `opens New ticket with the epic fixed on Shift+C for an epic` (`open` called with `('', { parent: 'DEV-0010' })`, the event's `defaultPrevented` true); `does nothing on Shift+C for a ticket that is not an epic` (`open` not called, `defaultPrevented` false); `leaves plain c to the board`; `does nothing for a viewer, while a field takes typing or while a dialog is open`. `useTicketActions.test.js` (mock `useNewTicketModal`; `TICKET` gains `type: 'epic'` in the epic cases): `offers New ticket in this epic first for an epic with write access` (keys `['newTicket','link','path','archive','delete']`); `leaves it out for another type, for a viewer and without a write store`; `opens the modal with the epic fixed once the menu has closed` (`run('newTicket')`, `open` not called yet, then after `await nextTick()` called with `('', { parent: 'DEV-0033' })`) and `expands the Tickets section before it opens the modal` (`expand` called with `'tickets'` before `open`). In `useDrawerShortcuts.test.js` add `expands the Tickets section before it opens the modal on Shift+C` (mock `useDrawerCollapse` with an `expand` spy; `expand` called with `'tickets'` before `open`).
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useShortcutTable.test.js tests/useDrawerShortcuts.test.js tests/useTicketActions.test.js` → FAIL on each new assertion (the row, the action and the item do not exist, so each lookup and call count is wrong).
- [x] **Step 3: Implement.** Add the table row; in `useDrawerShortcuts.js` import `useNewTicketModal` and `useDrawerCollapse`, add the action and change `onKey` as written; in `useTicketActions.js` import `nextTick`, `useNewTicketModal` and `useDrawerCollapse`, add the item and the `newTicket` branch of `run`, and extend the JSDoc (`ticket` now has `type`). `TicketMenu.vue` receives its `plus` glyph in Task 9. Update the JSDoc of `useDrawerShortcuts` (the keys that work while the drawer is open) for Shift+C.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS; `npx vitest run` → pass; `npx eslint src/composables tests --max-warnings 0 && npx prettier --check src/composables tests` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/useShortcutTable.js web/src/composables/useDrawerShortcuts.js web/src/composables/useTicketActions.js web/tests && git commit -m "feat: add a ticket to an epic with Shift+C or the more actions menu"`.

### Task 9: `EpicTickets.vue`, `EpicTicketRow.vue` and the drawer wiring

**Kind:** peripheral (components over the tested composables)
**Breaking cases:** at 390 px a row with a title long enough to wrap must show code and title on the first line and the column and points on the second, with no sideways scroll (targets a nowrap title pushing the page wider); an epic with no ticket must show the empty message, the "0 of 0 tickets done, 0 of 0 points" line and an empty bar (targets a list or bar drawn for no rows); on a read-only board the Add button, and with it the Add focus stop, must be absent while the rows keep their one Tab stop (targets a Tab order that counts a hidden button); with the Tickets section collapsed the heading keeps its count and Add button while the progress line, bar and rows fold, and Add on it expands the section before the modal opens (targets an Add that opens the modal over a hidden list); the toggle button must be the heading's first focus stop and the rows' one Tab stop must be skipped while collapsed (targets Tab reaching a hidden row).

**Files:**

- Create: `web/src/components/ticket/EpicTickets.vue`, `web/src/components/ticket/EpicTicketRow.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue` (`#footer`), `web/src/components/ticket/TicketMenu.vue` (`#lead`)
- Test: `web/tests/EpicTickets.test.js`

**Interfaces:**

- Consumes: `useEpicTickets(code) -> { rows, total, line, percent, isDone, isTabbable, onFocusin, onKeydown }` (Task 6); `useDrawerCollapse() -> { isCollapsed, toggle, expand }` (Task 7a) and the collapsible `SectionHeader` with `collapsed`, `controls` and `@toggle` (Task 7b); `useNewTicketModal().open(name, preset)` (Tasks 3 and 7); `useTicketRoute().open(code)`; `useBoard().columnDot(name) -> string`, `columnTitle(name) -> string`; `SectionHeader` with `title`, `count` and the `#actions` slot; `ProgressBar` with `modelValue` and `color`; the ticket's `code`, `title`, `type`, `column`, `points`.
- Produces: `<EpicTickets :epic="shown" :writable="canWrite" />` and `<EpicTicketRow :ticket="t" :tabbable="isTabbable(t.code)" @open="open" />`; the markup contract of Task 6 (`data-epic-ticket-list` on the `List`, `data-epic-ticket` on each row's `Button`); the Add button `Button size="x-small"` with `aria-label="Add a ticket to ${epic.code}"`, `title="Add"`, `<IconPlus /> Add`, calling `expand('tickets')` and then `open('', { parent: epic.code })`; the region `Block` `id="drawer-section-tickets"` with `data-section="tickets"` and `v-show`, holding the progress line, the bar and the list or the empty message; the list `aria-label="Tickets"`; the empty text `No tickets in this epic yet.`.

- [x] **Step 1: Write the feature test** `web/tests/EpicTickets.test.js` in the style of `web/tests/PlanningEpics.test.js` (mount with `createApp` and `h`, happy-dom, mock `useTicketRoute` with an `open` spy and `useNewTicketModal` with an `open` spy, seed `useBoard().tickets` and `useMeta().meta`): `heads the section with the count and the progress line` (`Tickets`, `5`, `2 of 5 tickets done, 8 of 17 points`, one `[role="progressbar"]` with `aria-hidden="true"`); `lists the open rows before the done rows, each with glyph, code, title, column name and points`; `reads the empty state` (`No tickets in this epic yet.`, `0 of 0 tickets done, 0 of 0 points`, no `li`); `shows the Add button for a writer, named and titled`, and `leaves it out when not writable`; `opens the modal with the epic fixed when Add is pressed` (`open` called with `('', { parent: 'E-1' })`); `opens a ticket when its row is pressed` (route `open` called with the row's code); `gives the rows one Tab stop` (exactly one row button with `tabindex="0"`, the others `-1`); `folds the line, the bar and the rows while collapsed and keeps the heading, the count and the Add button` (`useDrawerCollapse().toggle('tickets')`; the region is `display: none`, `5` and the Add button are still shown, the toggle reads `aria-expanded="false"`); `expands the section when Add is pressed on a collapsed one` (the toggle reads `aria-expanded="true"` and `open` is called with `('', { parent: 'E-1' })`).
- [x] **Step 2: Write the components** to the approved mockup. `EpicTickets.vue`: `SectionHeader` (title `Tickets`, `:count="total"`, `:collapsed="isCollapsed('tickets')"`, `controls="drawer-section-tickets"`, `@toggle="toggle('tickets')"`, the Add button in `#actions` while `writable`), then the region `Block` (`id="drawer-section-tickets"`, `data-section="tickets"`, `v-show="!isCollapsed('tickets')"`) holding the progress line (`line`) and a `ProgressBar :model-value="percent" color="success" aria-hidden="true"` as `PlanningEpic.vue` draws them, then either `EmptyMessage` or `List role="list" aria-label="Tickets" data-epic-ticket-list` with `@focusin="onFocusin"` and `@keydown="onKeydown"` holding one `EpicTicketRow` per row. `EpicTicketRow.vue` mirrors `PlanningEpic.vue`: a `ListItem` holding an unstyled `Button` (`:tabindex="tabbable ? 0 : -1"`, `:data-epic-ticket="ticket.code"`, `@click="emit('open', ticket.code)"`) with `TypeGlyph`, the code, the title, `StatusDot` with `columnDot(ticket.column)` and the visible `columnTitle(ticket.column)`, and the points; at 760 px and narrower the row wraps to two lines with `@media (max-width: 760px)` as `SectionHeader.vue` does, all colors from the board's tokens and a `:focus-visible` outline as `.planning-epic-button` has. In `ItemDetail.vue` add the `Block tag="section" class="item-detail-section"` with `<EpicTickets :epic="shown" :writable="canWrite" />` after the Links block and before the Documents block, `v-if="shown.type === 'epic'"`. In `TicketMenu.vue` add `<IconPlus v-else-if="item.glyph === 'plus'" />` to the `#lead` slot.
- [x] **Step 3: Run the checks.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/EpicTickets.test.js` → PASS; `npx vitest run && npm run lint && npm run lint:rules` → pass (`local/no-shared-class` passes with the new class names). Covered by: the feature test above and User Testing Guide steps 2 to 6, 9 and 10.
- [x] **Step 4: Commit** `git add web/src/components/ticket/EpicTickets.vue web/src/components/ticket/EpicTicketRow.vue web/src/components/ticket/ItemDetail.vue web/src/components/ticket/TicketMenu.vue web/tests/EpicTickets.test.js && git commit -m "feat: show an epic's tickets and progress in its ticket drawer"`.

### Testing

- [x] **Unit** · `useEpicTickets.test.js` (order, counts, singular and plural, reload, Tab stop, keys), `useTicketWrites.test.js` (the toast message), `useNewTicketModal.test.js` (the stay rule, the announcement), `useShortcutTable.test.js` (Shift+C row), `useDrawerShortcuts.test.js` (Shift+C action and its expand), `useTicketActions.test.js` (the menu item, its timing and its expand), `useDrawerCollapse.test.js` (the remembered sections), `useOutline.test.js` (the outline expands a collapsed section).
- [x] **Feature** · `EpicTickets.test.js` (heading, line, rows, empty, Add button for a writer, row open, one Tab stop, the collapsed state, Add on a collapsed section), `SectionHeader.test.js` (the toggle button and its state), `TicketBreadcrumbs.test.js` (an epic's header and a ticket's).
- [x] **Verification** · (VP-1 to VP-6 and VP-8 to VP-11 pass in the browser except the side-by-side match with the mockup in VP-1, which is the user's; see `progress/verification.md`.) Spec VP-1 to VP-6 and VP-8 to VP-11 are checked in the browser in Phase 3 (tick each after its check); `npx vitest run && npm run lint && npm run lint:rules` pass. *Ticked 2026-11-17 for the agent checks: every AC passes in `progress/verification.md`, AC-35 measured after the review fixes (only `GET /api/v1/tickets/ABC-0001`, the section drawn in the same DOM update as the content). AC-36's side-by-side match with the mockup is the user's, User Testing Guide step 15.*

##### Manual *(covers VP-1 to VP-6, VP-8 to VP-11)*

The User Testing Guide below is the manual for this phase; the agent runs every step except those it names under "Needs you".

---

## Phase 3: Browser verification

### Task 10: Verify in a browser

**Kind:** peripheral (verification, no code unless a check fails)
**Breaking cases:** the menu item's Create then Cancel must return focus to the More actions button (targets the opener recorded as the menu item that was removed); a create from the epic must leave the drawer on the epic while a create from the board's lane button opens the new ticket (targets the stay rule leaking into other callers); at 390 px each row must wrap to two lines with no sideways scroll (targets a nowrap title); an epic opened from a hidden column must show its code in the modal's disabled Epic field; a collapse must hold after a reload and after another ticket opens, and belong to one project folder (targets a key shared by every folder); the collapsed Comments section must expand when an outline heading inside it is picked (targets a scroll to a hidden heading); the chevron at 390 px must stay inside the body's left padding with no sideways scroll (targets a gutter hang wider than the padding); a collapsed region must take no height (targets a `display` rule that beats `v-show`); an epic's header must show no crumb beside a ticket's header that keeps both (targets a hidden crumb on every type).

**Files:**

- Modify: only a file a failing check points at; each fix is committed on its own with a Conventional Commits subject describing the code.
- Modify: `docs/dev/review/DEV-0114/progress/verification.md` (a note of each VP and what was measured; the folder is gitignored)

**Interfaces:**

- Consumes: the built board (`cd /storage/development/lioneil/diskette && make build`), the scratch project of the User Testing Guide Setup, the mockup `/storage/development/lioneil/diskette/docs/dev/review/DEV-0114/progress/mockup/index.html`.
- Produces: the VP results in `progress/verification.md` and the Verification boxes ticked.

- [x] **Step 1: Build and serve** per the User Testing Guide Setup, in the foreground; stop the server before the task ends.
- [x] **Step 2: States.** At 1440 px and 390 px, in the light and the dark theme, check hover, focus, the open more actions menu, the New ticket modal from the Add button, Shift+C and the menu item, the empty epic and the read-only board; read the Epic field's contrast and that Tab skips it; check each of the four section headings expanded and collapsed (hover and focus ring on the toggle, the chevron turned -90 degrees and hanging in the left padding, the count and the Add button kept), the epic's header beside a ticket's header, and a region that takes no height while collapsed.
- [x] **Step 3: VP-1 to VP-11** by Walkthrough steps 1 to 14: compare each epic's numbers with `$D list --json | jq '[.[]|select(.parent=="ABC-0001")]'`; read the network log (VP-1: only the ticket's own request when the drawer opens), `document.activeElement` after each Create and Cancel, the accessibility tree (the list named "Tickets", the Add button's name and title, each toggle's `aria-expanded` and `aria-controls`), `localStorage['diskette.drawer.collapsed']` after a collapse and a reload, and the created tickets with `$D list --json`.
- [x] **Step 4: VP-1 and AC-36 against the mockup are the user's.** Hand the user the states of Walkthrough step 15 and the two absolute paths (the mockup and the running board URL); no scripted capture is made.
- [x] **Step 5: Whole-ticket suites.** `cd /storage/development/lioneil/diskette/web && npx vitest run && npm run lint && npm run lint:rules` and `cd /storage/development/lioneil/diskette && go test ./internal/... -count=1` → all pass.
- [x] **Step 6: Commit** each fix on its own with a Conventional Commits subject that describes the code changed; a pass with no fix commits nothing.

### Testing

- [x] **Unit** · N/A: Phases 1 and 2 hold the unit tests; this phase adds none unless a fix needs one.
- [x] **Feature** · N/A: no feature test is added in this phase.
- [x] **Verification** · Spec VP-1 to VP-11 hold in the browser (tick each after its check; the mockup match of VP-1 is ticked after the user says there is no difference); the whole-ticket suites pass. *Ticked 2026-11-17: AC-1 to AC-35 and AC-37 to AC-47 pass (`progress/verification.md`, re-driven after the review fixes); AC-36's mockup match is the user's at User Testing Guide step 15. Suites at a08f583, and again after the rebase onto main at 25b0855: vitest 151 files and 1420 tests, `npm run lint` 0, `npm run lint:rules` 0, `npm run build` 0, `go test ./...` ok.*

##### Manual *(covers VP-1 to VP-11)*

The User Testing Guide below is the manual for this phase; the agent runs every step except those it names under "Needs you".

---

## User Testing Guide

*Rehearsed 2026-11-17: driven once, 6 steps corrected and re-driven; steps 2, 6, 7 and 12 re-driven after the review fixes, all passed.*
*Needs you: step 15, and steps 10 and 13 on a second device, because this machine's own LAN address shows a writable board.*

### Setup

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make and seed a scratch project (never the source repo):

        rm -rf /tmp/epic-guide && mkdir /tmp/epic-guide && cd /tmp/epic-guide && git init -q
        D=/storage/development/lioneil/diskette/diskette
        $D init --key ABC --name Epics
        $D new "Checkout" --type epic
        $D new "Search" --type epic
        $D new "Onboarding" --type epic
        $D new "Cart totals" --parent ABC-0001 --points 3 --column done
        $D new "Coupon codes" --parent ABC-0001 --points 5 --column done
        $D new "Payment form with saved cards, 3-D Secure and a title long enough to wrap onto a second line" --parent ABC-0001 --points 8 --column in-progress
        $D new "Tax rules" --parent ABC-0001 --column todo
        $D new "Gift wrap" --parent ABC-0001 --points 1
        $D new "Old checkout" --parent ABC-0001 --points 13
        $D move ABC-0009 archived
        $D new "Index query" --parent ABC-0002 --points 1 --column done
        $D new "Unrelated chore" --points 2
        $D team add guide --name "Guide User" && $D whoami guide
        $D comment ABC-0001 $'## One\n\nFirst.\n\n## Two\n\nSecond.\n\n## Three\n\nThird.'
        $D doc ABC-0001 spec

3. Run `$D serve --port 7799` in the foreground (Ctrl+C stops it) and open http://127.0.0.1:7799/planning in Chrome at a window 1440 px wide. A second terminal in `/tmp/epic-guide` with the same `D=` line runs the later commands.
4. For step 10 only: stop the server and run `$D serve --host 0.0.0.0 --port 7799` (without `--allow-writes`), and open `http://<this machine's LAN address>:7799/planning` from this machine; if the board still lets you add a ticket, use a second device.
5. For step 12 only: make a second scratch project to start the server from later: `rm -rf /tmp/epic-guide-2 && mkdir /tmp/epic-guide-2 && cd /tmp/epic-guide-2 && git init -q && $D init --key XYZ --name Other && $D new "Solo" --type epic`.

### Walkthrough *(covers VP-1 to VP-11)*

1. US-1, VP-1: on `/planning` press the `ABC-0001 Checkout` button of the Epics card. Expect the drawer for `ABC-0001` with a Tickets section between Links and Documents. Press Escape, open http://127.0.0.1:7799/board/ABC-0001 and expect the same section. Open http://127.0.0.1:7799/board/ABC-0011 (a feature) and expect no Tickets section. In DevTools Network, clear the log and open `ABC-0001` again: the only request is `GET /api/v1/tickets/ABC-0001`.
2. US-2, VP-1, VP-2: in the `ABC-0001` drawer expect the heading `Tickets` with the count `5` (the archived `ABC-0009` and `ABC-0011` are left out), the line `2 of 5 tickets done, 8 of 17 points` and a green bar at 40 percent that has `aria-hidden="true"`. Open `ABC-0002`: expect `1 of 1 ticket done, 1 of 1 point`. Compare with `$D list --json | jq '[.[]|select(.parent=="ABC-0001" and .column!="archived")]|{total:length,done:(map(select(.column=="done"))|length),points:(map(.points//0)|add)}'`.
3. US-3, VP-2: expect the open rows first (`ABC-0006`, `ABC-0007`, `ABC-0008`, in the relative order `$D list --json` gives them) and then the done rows (`ABC-0004`, `ABC-0005`), in one list. Each row shows the type glyph, code, title, the column's dot and name, and points; `ABC-0007` has no points and reads as the mockup draws it; `ABC-0006`'s long title wraps and does not push the row wider.
4. US-4, VP-3: press the row `ABC-0006`. Expect the drawer for `ABC-0006` with its Epic crumb reading `ABC-0001`. Press the crumb, then `Open ABC-0001` in its menu: the drawer shows `ABC-0001` again.
5. US-5, VP-4: with the drawer open on `ABC-0001`, press Tab from the close button until the Tickets title button, then once more to the Add button, then once more: focus is on the first row. Press Down twice, Up, End, Home: focus moves and stops at both ends. Press Tab: focus leaves the list (to Documents or Comments), and Shift+Tab returns to the row last focused. Press Enter on a row: its ticket opens in the drawer with focus on the drawer's close button, as J and K leave it. Open `ABC-0001` again, focus a row and press Space: its ticket opens.
6. US-6, VP-5, VP-6: open `ABC-0001`. Press the Add button (named "Add a ticket to ABC-0001", title "Add"): the modal is titled "New ticket", the Epic field reads `ABC-0001 Checkout`, disabled, at full contrast and skipped by Tab, and the Type menu's Epic item is disabled. Type `Receipt email`, points `2`, press Create. Expect the drawer still on `ABC-0001`, `Receipt email` as a new open row (`ABC-0012`), the count `6`, the line `2 of 6 tickets done, 8 of 19 points`, the toast `ABC-0012 added to ABC-0001`, and focus on the Add button. Press the Add button again and press Cancel: focus is on the Add button. Press Shift+C: the same modal; Cancel with Escape. Narrow the window to 700 px, press R to open the spec (it covers the ticket), then Shift+C: the spec closes and the same modal opens over the ticket; Cancel with Escape and restore the window. Press `.`: "New ticket in this epic" is the first item with a plus icon; press it: the same modal; Create `Order history`: the drawer stays on `ABC-0001`, the toast reads `ABC-0013 added to ABC-0001` and focus is on the More actions button. Press plain `c`: the modal opens with the Epic field at "No epic" and enabled; Escape. Open `ABC-0011`: no Add button, no "New ticket in this epic" item, and Shift+C does nothing. Press `?`: the drawer group lists "New ticket in this epic" with the keys Shift and C (the board lists the rows that need write access only for a writer; step 10 shows the read-only board without it).
7. US-7, VP-5, VP-7: on `/board` press `c`. Expect the Epic field after Sprint reading "No epic" with a dimmed epic glyph before it. Open it: `ABC-0001 Checkout`, `ABC-0002 Search`, `ABC-0003 Onboarding`, then `No epic`. Pick `ABC-0002 Search` (the glyph is now lit in the epic color), type `Search tips`, press Create: the new ticket opens in the drawer with its Epic crumb reading `ABC-0002` (a create from the board still opens the new ticket). Press `c` again, open the Type menu and pick Epic: the Epic field becomes disabled and reads "No epic". Cancel. Open `ABC-0001`, press the Add button, open the Type menu and hover the disabled Epic item: its title reads "An epic cannot be filed under an epic". Cancel. Use a lane's + button on the board: the same modal with the Epic field open.
8. US-8, VP-7: in the second terminal run `curl -s -w ' %{http_code}\n' -X POST http://127.0.0.1:7799/api/v1/tickets -H 'Content-Type: application/json' -d '{"title":"Via the API","parent":"ABC-0002"}'`. Expect status 201 and `"parent":"ABC-0002"`. Run it again with `"parent":"ABC-0099"`: expect 422 and `parent ABC-0099 does not exist`. With `"parent":"ABC-0011"`: expect 422 and `ABC-0011 is a feature, and only an epic can be a parent`. With `"type":"epic","parent":"ABC-0001"`: expect 422 and `an epic cannot have a parent`. Run `$D new "x" --parent ABC-0099`: it prints the same first message. The route's documentation names `parent`: `grep -n 'parent' /storage/development/lioneil/diskette/internal/httpserver/writes.go web/src/api/tickets.js` (from the repo) shows the request field and the JSDoc.
9. US-2, US-11, VP-8: open `ABC-0003` (Onboarding), the epic with no ticket: expect `No tickets in this epic yet.`, the line `0 of 0 tickets done, 0 of 0 points` and an empty bar. Narrow the window to 390 px and open `ABC-0001`: each row puts the column and points on a line under the code and title (a long title wraps over more lines above it), the progress line wraps under the heading, and the page does not scroll sideways (`document.documentElement.scrollWidth === window.innerWidth` in the console). Open the Add modal at 390 px: the Epic field fits and a long label is cut inside its trigger.
10. US-9, VP-8: on the read-only board from Setup step 4 open `ABC-0001`: the section and its rows show, there is no Add button, `.` opens a menu with no "New ticket in this epic" item, and Shift+C does nothing. *Needs you* when a second device is required.
11. US-10, VP-9: leave `ABC-0001` open, and in the second terminal run `$D new "Late addition" --parent ABC-0001 --points 3`, then `$D move ABC-0008 done`, then `$D edit ABC-0007 --points 13`, then `$D edit ABC-0012 --parent ABC-0002`. Expect each to update the list, the count and the line without a reload, within the live-update debounce, and the final line to read `3 of 7 tickets done, 9 of 33 points`.
12. US-12, VP-10: open `ABC-0001`. Each of Links, Tickets, Documents and Comments shows a heading with a chevron, the title and the count, expanded. Press the title of Links: the Links content folds, the heading keeps the chevron turned -90 degrees, the count and the Add button, and focus stays on the title. In DevTools the title is a `button` with `aria-expanded="false"` and an `aria-controls` that names the folded region, inside an `h5`. Press Space, then Enter: Links unfolds, then folds. Collapse Tickets (the progress line, the bar and the rows fold, the count `5` and the Add button stay), Comments (the hint folds with the comments) and Documents. Press Escape, open `ABC-0002`, then `ABC-0011`: every section is still collapsed. Reload: the four stay collapsed, and `localStorage['diskette.drawer.collapsed']` holds `{ "/tmp/epic-guide": { links: true, tickets: true, comments: true, documents: true } }`. Press Add on collapsed Links: Links expands and the form shows. Cancel, collapse Links, press Add on Documents: it expands and the Add document modal opens; cancel. Open `ABC-0001`, press Add on the collapsed Tickets, Shift+C and `.` then "New ticket in this epic", each with Tickets collapsed again between: Tickets expands before the modal shows; cancel each. Collapse Comments, hover the outline rail on the left, pick `Two` under Comments: Comments expands and the view scrolls to `Two`. Collapse any section that is open again, stop the server, run `$D serve --port 7799` from `/tmp/epic-guide-2` and open `/board/XYZ-0001`: every section is expanded; stop it, run it again from `/tmp/epic-guide` and open `ABC-0001`: the four collapses are back. An unreadable stored value: in the console run `localStorage.setItem('diskette.drawer.collapsed', '{not json')`, reload: every section is expanded.
13. US-9, US-11, US-12, VP-8, VP-10: on the read-only board from Setup step 4 open `ABC-0001`: every heading shown still toggles and no Add button shows (a viewer sees no empty Links or Documents section, so only Tickets and Comments show here). At 1440 px and then at a window 390 px wide, expanded and collapsed: the chevron hangs in the left padding of the drawer body, the titles are in line with the description and the rows, and `document.documentElement.scrollWidth === window.innerWidth` in the console. *Needs you* when a second device is required, as in step 10.
14. US-13, VP-11: open `ABC-0001` (an epic): the header shows its glyph, `ABC-0001` and the copy button, with no `No epic` and no `No sprint` crumb and no separator. Press Shift+E and S: nothing opens. Open `ABC-0006`: the header shows the `ABC-0001` crumb, the `No sprint` crumb and then its own code.
15. US-2, US-3, US-11, US-12, US-13, VP-1, light and dark: compare the section, its empty state, the read-only state, the Add modal, the 390 px rows, the collapsible headings expanded and collapsed, and the epic's header beside a ticket's header with the mockup `/storage/development/lioneil/diskette/docs/dev/review/DEV-0114/progress/mockup/index.html`, with hover, focus and the open more actions menu, in both themes. Contrast and focus rings hold in the dark theme. *Needs you.*

### Cleanup

1. Stop the server with Ctrl+C and run `rm -rf /tmp/epic-guide /tmp/epic-guide-2`.
