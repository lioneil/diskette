# Let a project turn sprints off

**Goal:** a project-wide sprints setting, `sprints: false` in `.diskette/config.yml`, changed from a "Use sprints" switch in Settings, `diskette sprint on|off`, the MCP tool `settings_update` and `PATCH /api/v1/settings`, and reported by the meta. While it is off, the web board hides Planning, the app bar's sprint chip, the Sprint filter, column and sort, the Done column's sprint choice, the cards' sprint codes and the ticket's Sprint field.

**Architecture:** `internal/config` reads the top-level `sprints` key and changes it with a text edit of that one value, so the rest of the file stays byte for byte as written. `domain.Service` exposes `Settings` (read from the file on every call) and `SetSettings` (under the repo lock), which the meta, the new route, the CLI and the MCP tool call. The web board reads `meta.sprints` and changes it through `useSprintsSetting`, which updates the meta at once and puts it back on a refusal.

**Tech stack:** Go with go.yaml.in/yaml/v3 v3.0.6, cobra, the go-sdk MCP server, testscript txtar tests; Vue 3 with Vitest and happy-dom.

## Global constraints

- Conventional Commits subject only, no trailers and no attribution of any kind. No ticket code, phase, task or AC label in source, tests, comments or commit messages that touch source.
- The write changes only the `sprints` value, or appends one `sprints:` line; every other byte of `config.yml` stays as it was. Re-encoding the YAML tree is ruled out: yaml.v3 v3.0.6 re-indents lists and respaces comments.
- `config.yml` with no `sprints` key means sprints on. `diskette init` writes no key.
- Turning sprints off leaves every sprint and ticket file unwritten, and every sprint command keeps working.
- Exact copy: section "Project", its text "Kept in `.diskette/config.yml` with the project.", card "Sprints", switch "Use sprints", hint "View and manage the sprints for the tickets.", toasts "Sprints turned off" and "Sprints turned on"; CLI lines `sprints are off` and `sprints are on`; load error `config.yml sprints: must be true or false`.
- No new CSS class, lint suppression or rule exception. A new `Flex` or `Grid` replacing markup with no gap passes `gap="none"`.
- Every hidden sprint part reads `isUsingSprints` from `useSprintsSetting`, which is true until the meta loads, so a project with sprints on never sees its sprint UI arrive late. The Done column's stored choice is ignored while sprints are off and never rewritten.
- Servers run in the foreground and are stopped before an agent finishes.
- UI changes are checked in a real browser at hover, focus, the dark theme and 390 px before hand-off.

## Code grounding

- Modify: `internal/config/config.go`: `Config` gains `Sprints *bool` and `UsesSprints`; `Load` reads the key; new `sprintsValue`, `ReadSprints` and `SetSprints`.
  - Reuse: `Load` already unmarshals `config.yml` into `keys map[string]yaml.Node` to refuse a `team` key; the `sprints` node comes from the same map. `store.Write` (`internal/store/file.go`, `Write`) writes through a temp file and a rename, as `WriteLocal` and `AddMember` use it. `AddMember`'s node-tree re-encode is the rejected alternative (Global constraints).
  - Tests: extends `internal/config/config_test.go`; core.
  - Layers: config only; the domain calls it.
- Modify: `internal/api/api.go`: `Meta` gains `Sprints bool` (`json:"sprints"`); new `Settings{Sprints bool}` (`json:"sprints"`).
  - Reuse: the shapes beside it (`Meta`, `Member`) that the CLI, MCP and HTTP all return.
  - Layers: shared JSON shapes.
- Create: `internal/domain/settings.go`: `SettingsEdit`, `Service.Settings`, `Service.SetSettings`.
  - Reuse: `Service.AddMember` (`internal/domain/team.go`) is the closest config write; it runs under `mutate`, which also refreshes the index and refuses while the active sprint file cannot be loaded (`checkActiveWritable`), neither of which a config change needs, so `SetSettings` takes `lock.Acquire(s.cfg.StateDir())` directly, as `mutate` does in `internal/domain/service.go`.
  - Tests: extends `internal/domain/domain_test.go` (its `setup` helper); core.
  - Layers: domain; the HTTP, CLI and MCP layers call it.
- Modify: `internal/httpserver/api.go`: `meta` fills `Sprints` from `s.svc.Settings()`.
  - Tests: extends `internal/httpserver/api_test.go` (its `openKeys`, `get` and `decode` helpers); core.
- Modify: `internal/httpserver/writes.go`: new `settingsRequest` and `Server.settings` handler.
  - Reuse: `decodeBody` (400 for bad JSON, unknown fields and a missing body) and `Server.write` (lock, refresh, error envelope), as `newSprint` uses them.
  - Tests: extends `internal/httpserver/writes_test.go`; core.
- Modify: `internal/httpserver/server.go`: `New` registers `PATCH /api/v1/settings`. The `writing(r) && !s.canWrite(r)` guard in `ServeHTTP` already refuses it from another device.
- Modify: `internal/cli/sprint.go`: `sprintCmd` adds `on` and `off`, and its `args` usage line names them.
  - Reuse: `a.with` (open the project, run, close) and `a.printJSON`, as `sprintStartCmd` uses them; lowercase confirmations as `started SPRINT-0001, 8 points committed`.
  - Tests: extends `cmd/diskette/testdata/sprints.txtar`; peripheral (thin wiring over `SetSettings`).
  - Layers: CLI.
- Modify: `internal/mcpserver/server.go` and `internal/mcpserver/tools.go`: tool `settings_update`, input `settingsInput`, handler `settingsUpdate`.
  - Reuse: `h.call`, as `sprintStart` uses it; the optional-field style of `sprintEditInput`.
  - Tests: extends `internal/mcpserver/server_test.go`, including the tool-name list in its tools test; peripheral.
  - Layers: MCP.
- Modify: `README.md`: a `## Configuration` section.
- Create: `web/src/api/settings.js`: `updateSettings(fields)` and the `Settings` typedef.
  - Reuse: `send` in `web/src/api/client.js`, as `createSprint` in `web/src/api/sprints.js` uses it.
  - Events and docs: JSDoc with `@param`, `@returns` and `@throws`, as `web/src/api/sprints.js` writes them.
- Modify: `web/src/api/meta.js`: the `Meta` typedef gains `sprints`.
- Create: `web/src/composables/useSprintsSetting.js`: `isUsingSprints` and `setUsingSprints`.
  - Reuse: `useMeta` (`meta`, module-level); `useToast().toast(message, 'warning')` for a refusal, as `useSprintWrites`'s `refused` does. The toast is announced by `Toaster.vue`'s `role="status"` live region, so no `useAnnounce` call.
  - Composable state: the save queue is module-level, shared by every caller, like `useMeta`'s `pending`. No watcher, so no effect scope.
  - Events and docs: `@returns` on the composable and `@param`/`@returns` on `setUsingSprints`.
  - Tests: new `web/tests/useSprintsSetting.test.js`, mocking `@/api/settings.js` as `web/tests/useSprintWrites.test.js` mocks `@/api/sprints.js`; core (the revert and ordering rules).
- Modify: `web/src/components/settings/SettingsModal.vue`: the Project section between Board and This board.
  - Props: `Switch` takes `makeControlProps`'s `label`, `hint` and `disabled`; nothing new.
  - Reuse: `SettingsSection` (title, `text` slot), `SettingsCard` (title), `Switch` with `v-model`-style binding, as the Epics card binds `isShowingEpics`.
  - Tier and composition: the page-level modal; containers `SettingsSection` and `SettingsCard`, control `Switch`; no native element.
  - Classes: none new; the path uses the existing `settings-modal-code` (already defined in this file).
  - Icons: none.
  - Storage: none; the setting is the project's, stored by the server.
  - Shared defaults: none changed.
  - Tests: extends `web/tests/SettingsModal.test.js`; peripheral.
  - Layers: web.
- Create (gitignored): `docs/dev/in-progress/DEV-0185/progress/mockup/index.html`: the static mockup.

### Phase 4: hiding the sprint UI

Layers for every file below: web only. The server, the API, the CLI and the MCP tools do not change: `meta` in `internal/httpserver/api.go` already reports `sprints`, and `useSprintsSetting` already reads it. Props, Events and docs (beyond the JSDoc lines named), Storage and Icons: none apply unless a line says so; no file below adds a prop, an event, a storage key or an icon. Every part reads `isUsingSprints` from `useSprintsSetting` (`web/src/composables/useSprintsSetting.js`), a module-level computed of `meta.value?.sprints !== false`, so it is true until the meta loads and every part shows as it does with sprints on.

- Modify: `web/src/composables/useShortcutTable.js`: rows and a group are marked `sprint: true`; `visibleGroups` gains a second parameter.
  - Reuse: the `write: true` row flag and `visibleGroups(canWrite)`, which already drops rows by a flag and then drops a group left with no rows. The flag goes on three rows and one group: the `Open Planning` row of the `go` group (`sequence: ['g', 'p']`, `action: 'planning'`), the whole `planning` group ('On the Planning page'), and the drawer row `Change the sprint` (`action: 'sprint'`).
  - Shared defaults: `visibleGroups(canWrite, isUsingSprints = true)`. Its callers are `ShortcutsModal.vue` (`visibleGroups(canWrite)`, updated below) and `web/tests/useShortcutTable.test.js`, whose calls pass one argument and keep today's result through the default. `findRow(scope, e)`, `startsSequence(e)` and `findSequence(e)` keep their signatures: their callers are `useShortcuts.js` (`findRow('planning', e)`, `findSequence(e)`, `findRow('board', e)`), `useDrawerShortcuts.js` (`findRow('drawer', e)`) and the table's test, and each caller skips a sprint row itself, as it skips a `write` row (`plan.write && !canWrite.value`, `row.write && !canWrite.value`), so no caller needs a new argument.
  - Events and docs: the `@returns` type of `visibleGroups` gains `isUsingSprints`, and the file's header comment names `sprint: true` beside `write: true`.
  - Tests: extends `web/tests/useShortcutTable.test.js`; core.
- Modify: `web/src/components/shortcuts/ShortcutsModal.vue`: `v-for="g in visibleGroups(canWrite, isUsingSprints)"`.
  - Reuse: `useSprintsSetting`, imported as `SettingsModal.vue` imports it through `SettingsProjectSection.vue`.
  - Tier and composition: unchanged; the template only passes one more value.
  - Tests: through `useShortcutTable.test.js` for the flag, and new `web/tests/ShortcutsModal.test.js` for the binding; the Manual checks the rendered modal.
- Modify: `web/src/composables/useShortcuts.js`: with sprints off, the `go` sequence row `planning` and every row of the `planning` group do nothing.
  - Reuse: its own skip of a `write` row on a read-only board. The sequence block becomes `go && !(go.sprint && !isUsingSprints.value)` before `actions[go.action]()`, and the `planning` lookup becomes `isUsingSprints.value ? findRow('planning', e) : undefined`. `actions.planning` (`router.push('/planning')`) is not reached while off.
  - Composable state: `isUsingSprints` is read inside `onKey` on every key, never copied at mount, so a toggle takes effect on the next key. The listener is added in `onMounted` and removed in `onScopeDispose`, as today.
  - Tests: extends `web/tests/useShortcutsGo.test.js` (its `mount` gains a `sprints` option that sets `meta.sprints`); core.
- Modify: `web/src/composables/useDrawerShortcuts.js`: `if (!row?.action || (row.write && !canWrite.value) || (row.sprint && !isUsingSprints.value)) return;` in `onKey`.
  - Reuse: the same line's `row.write` test.
  - Tests: extends `web/tests/useDrawerShortcuts.test.js` (the existing S case); core.
- Modify: `web/src/composables/useCommands.js`: the `Go to Planning` entry joins `list` only while `isUsingSprints.value` is true, by a conditional spread at its place between `Go to the board` and `Go to Tickets`, as the file already adds `Copy a link to this ticket` conditionally.
  - Tests: extends `web/tests/useCommands.test.js` (its `commands` helper gains a `sprints = true` option that sets `meta.sprints`); peripheral.
- Modify: `web/src/components/sidebar/Sidebar.vue`: the Planning `NavRow` takes `v-if="isUsingSprints"`.
  - Reuse: the file's `useMeta` destructuring beside it; `SettingsModal.vue`'s `v-if="meta"` on a section is the same kind of condition on a row.
  - Tier and composition: no new element; the `Coming Soon` Reports row (`hint: 'Comes with sprint planning'`) stays.
  - Tests: extends `web/tests/Sidebar.test.js` (its `mount(path)` gains a `sprints` option); peripheral.
- Modify: `web/src/pages/planning/[code].vue`: calls `usePlanningRedirect()`, which redirects to the board while sprints are off.
  - Reuse: the page keeps `useRecentRecorder()` and `PlanningMainWindow`; the redirect is the new composable below, so the page stays imports and calls (`local/no-littering`).
  - Tests: new `web/tests/PlanningPage.test.js`. No page has a test today and `Sidebar.test.js` is the closest router mock: a reactive `route` and a `vue-router` mock whose `useRouter` returns `{ replace }`. It stubs `PlanningMainWindow.vue` and `useRecentRecorder.js`; core.
- Create: `web/src/composables/usePlanningRedirect.js`: sends the Planning page to the board while sprints are off, keeping the ticket code.
  - Reuse: `useSprintsSetting` (`isUsingSprints`), `useCurrentView` (`view`), and `useRoute` and `useRouter` from `vue-router`, as `useTicketRoute.js` and `useColumnNavigation.js` (`router.push('/board')`) use them. `useBoardEpics.js` is the wiring it mirrors.
  - Composable state: the watcher is on shared state, so `wire()` makes it once in a detached `effectScope(true)` behind a module-level `scope` guard, as `useBoardEpics.js` does. It watches `[isUsingSprints, view]` with `immediate: true` and calls `router.replace` only while the view is `planning`, so a detached watcher never redirects from another page. The first call, from the Planning page's setup, captures the router and the route.
  - Events and docs: a JSDoc block on the exported function and on `wire` with `@param` tags.
  - Tests: through `web/tests/PlanningPage.test.js`, with a case that leaves the address alone once the view is the board; core.
- Modify: `web/src/layouts/default.vue`: `<SprintChip v-if="isUsingSprints" />`.
  - Reuse: `useSprintsSetting`; `SprintChip.vue` already renders nothing with no active sprint (`<template v-if="active">`), and `v-if` keeps its `useSprintChip` setup (`loadSprints()`, `loadMeta(true)`) from running at all while sprints are off.
  - Tests: new `web/tests/DefaultLayout.test.js`, which mounts the layout with a memory router and stubs the app bar's children and the live-update stream, as `AppBar.test.js` mounts the bar; peripheral.
- Modify: `web/src/composables/useBoardView.js`: `wire()` gains a watcher that clears the board's Sprint filter while sprints are off.
  - Reuse: its `wire()` and detached `effectScope(true)`, which already hold `watch([filters, sort], save, { deep: true })`; the clearing writes `filters.sprint = []`, so the existing watcher saves the cleared filter to `PREFERENCES.boardView` and `useFilterUrl`'s `watch(filters, writeAddress)` rewrites the address without `sprint[0]`.
  - Composable state: shared module state (`filters`) and a watcher made once in the detached scope: `watch(() => !isUsingSprints.value && filters.sprint.length > 0, (isStale) => { if (isStale) filters.sprint = []; }, { immediate: true })`. The getter yields a boolean, so a sprint filter set again while sprints are off (from an address, by `useFilterUrl`) turns it true again and is cleared again.
  - Shared defaults: `DEFAULT_FILTERS` keeps its `sprint: []` key; no caller changes.
  - Tests: extends `web/tests/useBoardViewRestore.test.js` (the file that reloads the module with storage set); core.
- Modify: `web/src/composables/useBoardFilters.js`: `menus` passes `['type', 'priority', 'assignee', 'label']` while sprints are off and the same list with `'sprint'` while they are on.
  - Reuse: `buildMenus(tickets, filters, keys)` of `useFilterMenus.js`, which builds one menu per key in the list it is given; `BoardToolbar.vue` draws `v-for="m in menus"`, so the toolbar needs no change.
  - Events and docs: the `menus` line of the JSDoc gains "the Sprint menu only while sprints are on".
  - Tests: new `web/tests/useBoardFilters.test.js`, mirroring `web/tests/useFilterMenus.test.js` for its tickets; core (it decides which filters exist).
- Modify: `web/src/composables/useTicketsView.js`: the menus, the filter and the sort follow the setting.
  - Reuse: its `wire()` and detached scope (`watch(archived, ...)`, `watch([pulse, reloaded], refetch)`); `MENU_KEYS`, `SORT_FIELDS` and `DEFAULT_SORT`.
  - Composable state: two watchers made once in `wire()`: the filter watcher of `useBoardView` above on this file's `filters.sprint`, and `watch(() => !isUsingSprints.value && sortBy.value[0]?.key === 'sprint', (isStale) => { if (isStale) sortBy.value = structuredClone(DEFAULT_SORT); }, { immediate: true })`. Two computeds are added: `menuKeys` (`MENU_KEYS` without `'sprint'` while off) used by `menus`, and `sortFields` (`SORT_FIELDS` without `'sprint'` while off) used by `sortItems`. `restore`, `anyMenuFilter`, `clear`, `pickSort` and `sortSaid` keep using `MENU_KEYS` and `SORT_FIELDS`, so a restored sprint filter loads, shows in Clear until the watcher empties it, and `sortSaid` never reads a field that is missing.
  - Shared defaults: no exported name or signature changes.
  - Tests: extends `web/tests/useTicketsView.test.js`; core.
- Modify: `web/src/components/tickets/TicketsTable.vue`: `:headers="headers"`, where `headers` comes from `useTicketsTable(table, HEADERS)`.
  - Reuse: its `HEADERS` array and `:headers`; the `item.sprint` slot is only drawn for a header that exists.
  - Tier and composition: unchanged; no class.
  - Tests: extends `web/tests/TicketsMainWindow.test.js` (the header row of the mounted table); peripheral.
- Modify: `web/src/composables/useTicketsTable.js`: `useTicketsTable(table, allHeaders)` also returns `headers`, a computed that leaves out the `sprint` header while sprints are off.
  - Reuse: the composable already provides the table's row handlers (`openRow`, `focusRow`, `ticket`), so the table's derived state stays in its own composable; `useItems.js` is the model for the `@template` JSDoc.
  - Composable state: a `computed` reading `isUsingSprints.value`, so a toggle rebuilds the headers. No watcher and no module state.
  - Events and docs: the JSDoc gains `@template` before the `@param` tags, the `allHeaders` `@param` and the `headers` line of `@returns`.
  - Tests: through `web/tests/TicketsMainWindow.test.js`; peripheral.
- Modify: `web/src/composables/useDoneWindow.js`: `source` is `days` while sprints are off.
  - Reuse: its `source` computed, now `isUsingSprints.value && setting.value === 'sprint' && active.value?.start ? 'sprint' : 'days'`. `setting`, `restore()` and the watcher that saves `PREFERENCES.done` are untouched, so the stored choice is neither read differently nor rewritten.
  - Composable state: no new state or watcher; one more read in an existing computed.
  - Shared defaults: `source`, `windowStart(now)` and `isRecent(ticket, start)` keep their signatures; callers are `useBoardView.js` (`windowStart`, `isRecent`), `useDoneLane.js` (`source`) and `SettingsModal.vue` (`setting`), and each gets the new result through `source`.
  - Tests: extends `web/tests/useDoneWindow.test.js`; core.
- Modify: `web/src/components/settings/SettingsModal.vue`: the Board section's first `SettingsCard` (the `RadioGroup` labelled "Done column") takes `v-if="isUsingSprints"`.
  - Reuse: the file already holds `isUsingSprints` through `SettingsProjectSection.vue`; it imports `useSprintsSetting` for this line. The Epics card stays.
  - Tests: extends `web/tests/SettingsModal.test.js` (its `mount(meta)`); peripheral.
- Modify: `web/src/components/board/KanbanCard.vue`: the sprint code's `Flex` (`class="kanban-card-sprint"`) becomes `v-if="ticket.sprint && isUsingSprints"`.
  - Reuse: `useSprintsSetting`, imported beside the card's other composables.
  - Classes: none new.
  - Tests: extends `web/tests/KanbanCard.test.js` (no sprint case yet); peripheral.
- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue`: the Sprint crumb's `Flex tag="li"` and the separator `li` after it are wrapped in `<template v-if="isUsingSprints">`, so one chevron goes with the crumb.
  - Reuse: its existing `<template v-if="!isEpic">`; `open('sprint')` from `useTicketBreadcrumbs.js` already does nothing when `chips.sprint.value` is null (`chips[crumb]?.value`, `chip?.open()`), which is the case while the crumb is not rendered, so that composable does not change.
  - Tests: extends `web/tests/TicketBreadcrumbs.test.js`; peripheral.
- Modify: `web/src/components/board/NewTicketModal.vue`: the `rows` computed's points row becomes `[{ field: 'points' }, ...(isUsingSprints.value ? [{ field: 'sprint', label: 'Sprint' }] : [])]`.
  - Reuse: the spread already used on the Epic row for `hasSeveralKeys`; the `Grid`'s `:columns="row.length === 1 ? 1 : 2"` already gives a lone Points field its own row.
  - Tier and composition: unchanged; no class.
  - Tests: extends `web/tests/NewTicketModal.test.js`; peripheral.
- Modify: `web/src/composables/useShortcutTable.js`: the two filter rows of the first group carry `offLabel`, and `visibleGroups` swaps it in while sprints are off.
  - Reuse: the row flags `write` and `sprint`, which `visibleGroups` already reads per row; `offLabel` is one more row key, read in the same `map`.
  - Shared defaults: `visibleGroups(canWrite, isUsingSprints = true)` keeps its signature and the labels with sprints on; `ShortcutsModal.vue` is the only caller that reads the label.
  - Tests: extends `web/tests/useShortcutTable.test.js` and `web/tests/ShortcutsModal.test.js`; peripheral.
- Modify: `web/src/composables/useBoardSort.js`: returns `orderName`, "Planning order" or "Board order" while sprints are off, and the `manual` choice reads it.
  - Reuse: `useSprintsSetting` (`isUsingSprints`); `useLaneSortable.js`, `useCardMoveKeys.js` and `useTicketContextMenu.js` read `orderName` from this composable. `usePlanningView.js` keeps its own "Planning order".
  - Composable state: computeds only, so a toggle changes the label at once.
  - Events and docs: the `@returns` type and sentence gain `orderName`.
  - Tests: extends `web/tests/useBoardViewManual.test.js`; peripheral.
- Modify: `web/src/composables/useLaneSortable.js`, `web/src/composables/useCardMoveKeys.js`, `web/src/composables/useTicketContextMenu.js`: the toast, the announcement and the menu hint name `orderName`.
  - Tests: extends `web/tests/useLaneSortable.test.js`, `web/tests/useCardMoveKeys.test.js` and `web/tests/useTicketContextMenu.test.js`; peripheral.
- Modify: `web/src/components/settings/SettingsModal.vue`: the Epics switch's `hint` reads "The Tickets page lists every epic." while sprints are off.
  - Reuse: the `isUsingSprints` the file already holds for the Done column card.
  - Tests: extends `web/tests/SettingsModal.test.js`; peripheral.
- Modify: `README.md`: the Configuration section gains the parts of the board that hide.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-7, AC-18, AC-19, AC-20, AC-27, AC-28 | VP-2, VP-5 | Task 1 mockup; Task 3 `internal/httpserver/api_test.go`; Task 7 `web/tests/SettingsModal.test.js` |
| US-2 | AC-8, AC-17, AC-21, AC-22, AC-26, AC-29 | VP-2, VP-4, VP-5 | Task 3 `writes_test.go`, `domain_test.go`; Task 6 `web/tests/useSprintsSetting.test.js`; User Testing Guide steps 4 and 5 |
| US-3 | AC-8, AC-21, AC-22, AC-26 | VP-2, VP-5 | Task 6 `useSprintsSetting.test.js`; User Testing Guide step 8 |
| US-4 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 | VP-1 | Task 2 `internal/config/config_test.go`; Task 3 `domain_test.go` |
| US-5 | AC-7, AC-11, AC-20, AC-25, AC-28 | VP-2, VP-5 | Task 3 `writes_test.go`; Task 7 `SettingsModal.test.js`; User Testing Guide step 11 |
| US-6 | AC-10, AC-11, AC-23, AC-24, AC-31 | VP-2, VP-5 | Task 3 `writes_test.go`; Task 6 `useSprintsSetting.test.js`; User Testing Guide step 10 |
| US-7 | AC-8 to AC-16, AC-30 | VP-2, VP-3 | Task 3; Task 4 `sprints.txtar`, `internal/mcpserver/server_test.go`; Task 5 README; Task 11 README |
| US-8 | AC-7, AC-20 | VP-2, VP-5 | Task 3 `api_test.go`; User Testing Guide step 9 |
| US-10 | AC-30, AC-32, AC-33, AC-34, AC-35, AC-36, AC-49, AC-50, AC-51, AC-52 | VP-3, VP-6 | Task 8 `Sidebar.test.js`, `PlanningPage.test.js`, `useCommands.test.js`, `useShortcutsGo.test.js`, `useShortcutTable.test.js`; Task 11 README; User Testing Guide steps 16, 17, 22, 23, 24 |
| US-11 | AC-37, AC-49 | VP-6 | Task 8 `layouts/default.vue` (no layout test: Phase 4 Manual and User Testing Guide step 17) |
| US-12 | AC-38, AC-39, AC-40, AC-41, AC-42, AC-43, AC-44, AC-49 | VP-6 | Task 9 `useBoardFilters.test.js`, `useBoardViewRestore.test.js`, `useTicketsView.test.js`, `TicketsMainWindow.test.js`, `useDoneWindow.test.js`, `SettingsModal.test.js`; Task 10 `KanbanCard.test.js`; User Testing Guide steps 14, 15, 17, 18, 19 |
| US-13 | AC-36, AC-45, AC-46, AC-47, AC-49 | VP-6 | Task 8 `useDrawerShortcuts.test.js`, `useShortcutTable.test.js`; Task 10 `TicketBreadcrumbs.test.js`, `NewTicketModal.test.js`; User Testing Guide steps 20, 21, 22 |
| US-14 | AC-48 | VP-6 | Task 8 `Sidebar.test.js`, `useCommands.test.js`, `useShortcutTable.test.js`; Task 9 `useDoneWindow.test.js`, `SettingsModal.test.js`, `useTicketsView.test.js`; Task 10 `KanbanCard.test.js`, `TicketBreadcrumbs.test.js`, `NewTicketModal.test.js`; User Testing Guide step 26 |

## Phase 1: Mockup

A static mockup of the Settings modal with the Project section, which the user approves before Phase 3 builds it. It runs alongside Phase 2.

### Task 1: Settings modal mockup

**Kind:** peripheral (a static HTML file outside the build)
**Breaking cases:** the 390 px frame with the long path `.diskette/config.yml` in the section text (wrapping, targets sideways scroll); the read-only frame (disabled switch contrast in the dark theme, targets an unreadable label)

**Files:**

- Create: `docs/dev/in-progress/DEV-0185/progress/mockup/index.html` (gitignored by `local_kinds: progress`)

- [x] **Step 1: Build the mockup.** One self-contained HTML file, styled with today's CSS copied from `web/src/components/settings/SettingsModal.vue`, `SettingsSection.vue`, `SettingsCard.vue`, `web/src/components/controls/Switch.vue` and `ControlSelection.vue`, and the tokens in `web/src/styles/`. It shows the whole modal as it looks today (Appearance, Board with the Done column radios and the Epics switch, This board) plus the new section between Board and This board:

  ```
  SettingsSection (title "Project")
    #text: Kept in <code.settings-modal-code>.diskette/config.yml</code> with the project.
    SettingsCard (title "Sprints")
      Switch (label "Use sprints", hint "View and manage the sprints for the tickets.")
  ```

  Frames: 1440 px and 390 px, each in the light and the dark theme; the switch on, off, focused (keyboard focus ring), and disabled (read-only board, shown on and off). A toolbar switches theme and width, and a toast "Sprints turned off" is shown in the frame where the switch is off. A "Deviations" list at the top reads "None: the section reuses SettingsSection, SettingsCard and Switch as they look today".
- [x] **Step 2: Open it in a browser and check each frame.** No sideways scroll at 390 px; the hint wraps under the label as the Epics hint does.
- [x] **Step 3: Hand it to the user** with its absolute path, `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0185/progress/mockup/index.html`, and wait for approval before Phase 3. Record the approval date in the spec's opening line.

### Testing

- [x] **Unit** · N/A: a static mockup.
- [x] **Feature** · N/A: a static mockup.
- [x] **Verification** · the user approved the mockup on 2026-11-24, with the hint "View and manage the sprints for the tickets."

##### Manual

N/A: the user reviews the mockup.

## Phase 2: Server, CLI and MCP

The setting is read, written, reported and changed from every non-browser entry point; it ships and is testable without the web board.

### Task 2: The `sprints` key in `internal/config`

**Kind:** core (the file write every entry point goes through)
**Breaking cases:** a hand-written `config.yml` with 4-space list indent, a flow list, a quoted string, a comment after `sprints: true   # off for kanban` and no trailing newline (targets a write that re-renders or eats bytes); `sprints: yes` and an empty `sprints:` (targets a YAML 1.1 bool or a null read as off)

**Files:**

- Modify: `internal/config/config.go`
- Test: `internal/config/config_test.go`

**Interfaces:**

- Consumes: `store.Write(path string, data []byte, expectedHash string) (string, error)`; `fail.New(kind fail.Kind, message, hint string) error`.
- Produces:
  - `Config.Sprints *bool` with tag `yaml:"-"`, and `func (c *Config) UsesSprints() bool` (true unless `Sprints` points at false).
  - `func ReadSprints(dir string) (bool, error)`: the file's setting, true when the key is missing.
  - `func SetSprints(dir string, on bool) error`.

- [x] **Step 1: Write the tests.**
  - `TestASprintsKeyThatIsMissingReadsOn`: `Init` a project; `Load(dir).UsesSprints()` is true and `ReadSprints(dir)` is true.
  - `TestASprintsValueThatIsNotABooleanRefusesToLoad`: for `sprints: yes`, `sprints: "false"`, `sprints:` (null) and `sprints: [true]`, `Load` fails with message `config.yml sprints: must be true or false`, and `ReadSprints` fails with the same message.
  - `TestSetSprintsAppendsTheKey`: on an `Init` file, `SetSprints(dir, false)`; the file equals the old bytes plus `sprints: false\n`; with the trailing newline removed first, the result is old bytes plus `\nsprints: false\n`.
  - `TestSetSprintsChangesOnlyTheValue`: on the hand-written file from Breaking cases with `sprints: true   # off for kanban` in the middle, `SetSprints(dir, false)`; the file equals the input with `true` replaced by `false` on that line and nothing else (compare whole byte slices).
  - `TestSetSprintsLeavesAMatchingValueUnwritten`: with `sprints: false`, set the file's mtime to a fixed past time, `SetSprints(dir, false)`; bytes and mtime are unchanged.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/config/ -run 'Sprints'` fails on the assertions against stubs `ReadSprints` returning `true, nil` and `SetSprints` returning `nil`.
- [x] **Step 3: Implement.** In `internal/config/config.go`:
  - `sprintsValue(data []byte) (*yaml.Node, error)` unmarshals into `map[string]yaml.Node` and returns the `sprints` node, nil when missing. The node must be a scalar whose resolved tag is `!!bool`, so only `true`/`false` (any case yaml.v3 resolves) pass and `yes`, a quoted string and a null are refused:

    ```go
    n, ok := keys["sprints"]
    if !ok {
        return nil, nil
    }
    if n.Kind != yaml.ScalarNode || n.ShortTag() != "!!bool" {
        return nil, fail.New(fail.Validation, "config.yml sprints: must be true or false", "")
    }
    return &n, nil
    ```

  - `Load` calls `sprintsValue` on the data it read, after its `team` check, and sets `c.Sprints` from `n.Decode(&b)` when the node is present.
  - `ReadSprints` reads the file and decodes it the same way.
  - `SetSprints` reads the file and finds the node. A missing node reads as on: with `on` true it returns nil without writing, and with `on` false it appends `sprints: false\n`, adding `\n` first when the data does not end with one. When the node decodes to `on`, it returns nil without writing. Otherwise it replaces the value's bytes in place:

    ```go
    // Column counts characters; the text before a top-level value is the ASCII key, and the check below refuses
    // anything else.
    at := lineStart(data, n.Line) + n.Column - 1
    if at < 0 || at+len(n.Value) > len(data) || string(data[at:at+len(n.Value)]) != n.Value {
        return fail.New(fail.Validation, "config.yml sprints: cannot be changed in place", "set sprints: "+value+" in "+File+" by hand")
    }
    out := slices.Concat(data[:at], []byte(value), data[at+len(n.Value):])
    ```

    `lineStart(data, line)` is the byte offset after the `(line-1)`th `\n`. Before writing, `SetSprints` runs `sprintsValue(out)` and checks it decodes to `on`, then writes with `store.Write(path, out, "")`.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/config/`.
- [x] **Step 5: Commit.** `feat(config): read and write a project's sprints setting`

### Task 3: `Settings`, `SetSettings`, the meta field and `PATCH /api/v1/settings`

**Kind:** core (the shared service and route every client calls)
**Breaking cases:** `PATCH` with `{}` after the file was set to false by hand (targets a handler that writes a default true); a request from another device (targets a write past the `canWrite` guard, with the file left as it was)

**Files:**

- Modify: `internal/api/api.go`
- Create: `internal/domain/settings.go`
- Modify: `internal/httpserver/api.go`, `internal/httpserver/writes.go`, `internal/httpserver/server.go`
- Test: `internal/domain/domain_test.go`, `internal/httpserver/api_test.go`, `internal/httpserver/writes_test.go`

**Interfaces:**

- Consumes: `config.ReadSprints(dir string) (bool, error)`; `config.SetSprints(dir string, on bool) error`; `lock.Acquire(stateDir string) (*lock.Lock, error)` and `(*lock.Lock).Release() error`; `decodeBody(w, r, v any) bool`; `(s *Server) write(w, code string, fn func() (int, any, error))`.
- Produces:
  - `api.Settings struct { Sprints bool \`json:"sprints"\` }` and `api.Meta.Sprints bool \`json:"sprints"\``.
  - `domain.SettingsEdit struct { Sprints *bool }`.
  - `func (s *Service) Settings() (api.Settings, error)`.
  - `func (s *Service) SetSettings(e SettingsEdit) (api.Settings, error)`.
  - Route `PATCH /api/v1/settings`, body `{"sprints": <bool>}` with the field optional, answer 200 with `api.Settings`.

- [x] **Step 1: Write the tests.**
  - `internal/domain/domain_test.go`, `TestSetSettingsTurnsSprintsOffAndOn`: off, then on, each returning the setting and leaving `config.ReadSprints` matching; `SetSettings(SettingsEdit{})` returns the current setting and leaves the file's bytes unchanged.
  - `internal/domain/domain_test.go`, `TestTurningSprintsOffLeavesAnActiveSprintAlone`: plan and start a sprint with two tickets, hash every file under the tickets root, turn sprints off; every hash is unchanged.
  - `internal/httpserver/api_test.go`, `TestMetaReportsTheSprintsSetting`: the meta gives `"sprints": true`; after `config.SetSprints(dir, false)` straight on the file, the next meta gives `false`.
  - `internal/httpserver/writes_test.go`, `TestSettingsTurnsSprintsOff`: `PATCH /api/v1/settings` `{"sprints":false}` answers 200 `{"sprints":false}` and the file reads false; `{}` answers 200 `{"sprints":false}`; `{"sprints":"no"}`, `[]` and `{"sprint":false}` answer 400 with code `validation`.
  - `internal/httpserver/writes_test.go`, `TestSettingsIsRefusedFromAnotherDevice`: the request with a non-loopback `RemoteAddr`, as the existing another-device write tests build it, answers 403 and the file's bytes are unchanged.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/ ./internal/httpserver/ -run 'Settings|Sprints'` fails on the assertions (with stub `Settings`/`SetSettings` returning `api.Settings{Sprints: true}, nil` and the route registered to a handler answering `{"sprints":true}`).
- [x] **Step 3: Implement.**
  - `internal/domain/settings.go`: `Settings` calls `config.ReadSprints(s.cfg.Dir)`. `SetSettings` returns `s.Settings()` when `e.Sprints` is nil; otherwise it takes `lock.Acquire(s.cfg.StateDir())`, defers `Release`, calls `config.SetSprints(s.cfg.Dir, *e.Sprints)`, and returns `s.Settings()`.
  - `internal/httpserver/api.go`, `meta`: after `DocKinds`, `settings, err := s.svc.Settings()`; return the error; set `m.Sprints`.
  - `internal/httpserver/writes.go`: `settingsRequest struct { Sprints *bool \`json:"sprints"\` }` and `settings(w, r)`, which decodes with `decodeBody` and calls `s.write(w, "", ...)` returning `http.StatusOK` and `s.svc.SetSettings(domain.SettingsEdit{Sprints: in.Sprints})`. Its doc comment: "settings changes the project's settings the request names, as diskette sprint on and off do."
  - `internal/httpserver/server.go`, `New`: `s.mux.HandleFunc("PATCH /api/v1/settings", s.settings)` after the sprint routes.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/...`.
- [x] **Step 5: Commit.** `feat(api): report and change the sprints setting`

### Task 4: `diskette sprint on|off` and the MCP tool `settings_update`

**Kind:** peripheral (thin wiring over `SetSettings`, tested at the command and tool entry points)
**Breaking cases:** `diskette sprint off` run twice (targets a second run that errors or rewrites the file); `settings_update` with no arguments after the file was set to false (targets a tool that writes a default)

**Files:**

- Modify: `internal/cli/sprint.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`
- Test: `cmd/diskette/testdata/sprints.txtar`, `internal/mcpserver/server_test.go`

**Interfaces:**

- Consumes: `func (s *Service) SetSettings(e domain.SettingsEdit) (api.Settings, error)`; `domain.SettingsEdit struct { Sprints *bool }`; `api.Settings struct { Sprints bool \`json:"sprints"\` }`; `(a *app) with(fn func(*domain.Service) error) error`; `(a *app) printJSON(v any) error`; `(h *handlers) call(fn func() (any, error)) (*mcp.CallToolResult, any, error)`.
- Produces: commands `diskette sprint on` and `diskette sprint off`; MCP tool `settings_update` with input `settingsInput struct { Sprints *bool \`json:"sprints,omitempty" jsonschema:"true to use sprints, false to stop; left out to keep the setting"\` }`.

- [x] **Step 1: Write the tests.**
  - `cmd/diskette/testdata/sprints.txtar`, a new block `# sprints can be turned off and on for the project` after the existing ones:

    ```
    diskette sprint off
    stdout '^sprints are off$'
    grep '^sprints: false$' .diskette/config.yml
    diskette sprint off
    stdout '^sprints are off$'
    grep -count=1 '^sprints:' .diskette/config.yml
    diskette sprint list
    stdout 'SPRINT-0001'
    diskette --json sprint on
    stdout '^\{"sprints":true\}$'
    grep '^sprints: true$' .diskette/config.yml
    diskette sprint on --help
    stdout 'saved as sprints: true in \.diskette/config\.yml'
    diskette sprint off --help
    stdout 'Existing sprints and the sprint commands are left as they are'
    ```

    `diskette sprint list` after the second `off` proves the sprint commands still answer with sprints off.
  - `internal/mcpserver/server_test.go`: add `settings_update` to the sorted `want` list in the tools test; a new `TestSettingsUpdateTurnsSprintsOff` calls `settings_update` with `{"sprints": false}`, expects `{"sprints": false}` and `config.ReadSprints` false, then calls it with `{}` and expects `{"sprints": false}` again.
- [x] **Step 2: Implement.**
  - `internal/cli/sprint.go`: `a.sprintUseCmd(on bool) *cobra.Command`, added twice to `sprintCmd`'s `AddCommand` after `sprintCompleteCmd`, with `args(0, "sprint on")` or `args(0, "sprint off")`; the group's `args` usage line becomes `sprint new|edit|start|add|remove|complete|on|off|list|show`. `Short`: "Turn sprints on for the whole project" or "Turn sprints off for the whole project". `Long`: "Turn sprints on for the whole project, saved as sprints: true in .diskette/config.yml." or "Turn sprints off for the whole project, saved as sprints: false in .diskette/config.yml. Existing sprints and the sprint commands are left as they are." It prints `sprints are on` or `sprints are off`, or `a.printJSON(settings)` with `--json`.
  - `internal/mcpserver/tools.go`: `settingsInput` and `settingsUpdate`, which calls `h.svc.SetSettings(domain.SettingsEdit{Sprints: in.Sprints})` through `h.call`.
  - `internal/mcpserver/server.go`: `mcp.AddTool(s, &mcp.Tool{Name: "settings_update", Description: "Turn sprints on or off for the whole project, saved in .diskette/config.yml; a field left out is kept. Returns the project's settings."}, h.settingsUpdate)` after `sprint_complete`.
- [x] **Step 3: Run the tests.** `go test ./cmd/... ./internal/...` passes.
- [x] **Step 4: Commit.** `feat(cli): turn sprints on or off from the CLI and MCP`

### Task 5: README Configuration section

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: documentation only.

**Files:**

- Modify: `README.md`

- [x] **Step 1: Write the section** after the paragraph about the Done column and before `## Building`:

  ```markdown
  ## Configuration

  A project's shared settings are in `.diskette/config.yml`, which git shares with the team. `sprints: false` turns sprints off for everyone: `diskette sprint off` and `diskette sprint on` change it, as do the Use sprints switch in the board's Settings and the MCP tool `settings_update`. Without the key, sprints are on.
  ```

- [x] **Step 2: Commit.** `docs: describe the sprints setting in the README`

### Testing

- [x] **Unit** · `internal/config/config_test.go`: missing key reads on; `yes`, `"false"`, null and a list refuse to load with `config.yml sprints: must be true or false`; append with and without a trailing newline; in-place change on the hand-written file, compared byte for byte; matching value leaves bytes and mtime unchanged. `internal/domain/domain_test.go`: off and on, an empty edit, an active sprint's files unchanged.
- [x] **Feature** · `internal/httpserver/api_test.go` and `writes_test.go`: the meta's `sprints` follows a file change; PATCH answers 200, keeps on `{}`, 400 on bad bodies, 403 from another device with the file unchanged. `cmd/diskette/testdata/sprints.txtar`: `sprint off` twice, `--json sprint on`, the `--help` text. `internal/mcpserver/server_test.go`: `settings_update` with and without `sprints`.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 (use the `verification` skill). Driven 2026-11-24 on a scratch project; the first run found `sprint on` writing `sprints: true` to a file with no key, fixed and re-driven. AC-1: pass (VP-1). AC-2: pass (VP-1). AC-3: pass (VP-1). AC-4: pass (VP-1). AC-5: pass (VP-1). AC-6: pass by reading `SetSettings` (VP-1). AC-7: pass (VP-2). AC-8: pass (VP-2). AC-9: pass (VP-2). AC-10: pass (VP-2). AC-11: pass by `TestSettingsIsRefusedFromAnotherDevice` (VP-2). AC-12: pass (VP-3). AC-13: pass (VP-3). AC-14: pass (VP-3). AC-15: pass (VP-3). AC-16: pass (VP-3). AC-17: pass (VP-4). AC-29: pass, 2 ms (VP-2). AC-30: pass (VP-3). AC-6 (the lock) is verified by reading `SetSettings` in `internal/domain/settings.go`: a held lock makes `lock.Acquire` wait its full timeout, too slow for a unit test.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build the binary:

   ```
   go build -o /tmp/claude-1000/dk185/diskette ./cmd/diskette
   ```

2. Make a scratch project with a sprint:

   ```
   rm -rf /tmp/claude-1000/dk185/proj
   mkdir -p /tmp/claude-1000/dk185/proj
   cd /tmp/claude-1000/dk185/proj
   git init -q
   /tmp/claude-1000/dk185/diskette init --key ABC
   /tmp/claude-1000/dk185/diskette new 'Cache the config' --points 3
   /tmp/claude-1000/dk185/diskette new 'Fix the parser' --points 5
   /tmp/claude-1000/dk185/diskette sprint new 'Checkout polish'
   /tmp/claude-1000/dk185/diskette sprint add SPRINT-0001 ABC-0001 ABC-0002
   /tmp/claude-1000/dk185/diskette sprint start SPRINT-0001
   git add -A
   git commit -qm seed
   ```

3. Turn sprints off and expect only the config to change:

   ```
   /tmp/claude-1000/dk185/diskette sprint off
   git status --short
   git diff
   ```

   Expect `sprints are off`, `M .diskette/config.yml` alone, and a diff of one added line `+sprints: false`.
4. Edit `.diskette/config.yml` by hand: indent the `columns` list by 4 spaces, add `# kanban for now` after `sprints: false`, commit, run `sprint on`, and expect `git diff` to show only `-sprints: false   # kanban for now` and `+sprints: true   # kanban for now` (the comment and spacing kept).
5. Set `sprints: maybe` by hand and expect `/tmp/claude-1000/dk185/diskette list` to fail with `config.yml sprints: must be true or false`. Restore it with `git checkout .diskette/config.yml`.
6. Start the board in the foreground in a second shell: `/tmp/claude-1000/dk185/diskette serve --port 7785`.
7. Read the meta and expect `"sprints":true`:

   ```
   curl -s http://127.0.0.1:7785/api/v1/meta
   ```

8. Turn sprints off over the API and time it; expect `{"sprints":false}` and a time under 0.3:

   ```
   curl -s -w ' %{time_total}\n' -X PATCH -H 'Content-Type: application/json' -d '{"sprints":false}' http://127.0.0.1:7785/api/v1/settings
   ```

9. Send `{}`, then `{"sprints":"no"}`; expect `{"sprints":false}`, then a 400 with code `validation`.
10. In the first shell run `/tmp/claude-1000/dk185/diskette sprint on`, then read the meta again; expect `"sprints":true` with no server restart.
11. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/claude-1000/dk185`.

## Phase 3: The Settings switch

The board shows and changes the setting. Starts once the user approves the Phase 1 mockup.

### Task 6: `updateSettings` and `useSprintsSetting`

**Kind:** core (the optimistic change, its revert and the order of saves)
**Breaking cases:** off then on before the first save answers, with the first refused (targets a revert that overwrites the later toggle's state or a toast order that lies); a toggle while the meta has not loaded (targets a write with no project state)

**Files:**

- Create: `web/src/api/settings.js`, `web/src/composables/useSprintsSetting.js`
- Modify: `web/src/api/meta.js` (typedef)
- Test: `web/tests/useSprintsSetting.test.js`

**Interfaces:**

- Consumes: `send(method: string, url: string, body?: object) => Promise<object | null>` from `@/api/client.js`; `useMeta() => { meta: Ref<Meta | null>, canWrite: ComputedRef<boolean> }`; `useToast() => { toast(message: string, kind?: string) }`. The server answers `PATCH /api/v1/settings` with `{ sprints: boolean }`, or throws an `ApiError` whose `message` is the server's.
- Produces:
  - `updateSettings(fields: { sprints?: boolean }) => Promise<Settings>` in `web/src/api/settings.js`, with `@typedef {object} Settings` and `@property {boolean} sprints - Whether the project uses sprints.`
  - `Meta` typedef gains `@property {boolean} sprints - Whether the project uses sprints: config.yml's sprints key, true when it is missing.`
  - `useSprintsSetting() => { isUsingSprints: ComputedRef<boolean>, setUsingSprints: (value: boolean) => Promise<void> }`.

- [x] **Step 1: Write the tests** in `web/tests/useSprintsSetting.test.js`, mocking `@/api/settings.js` with `vi.hoisted` as `web/tests/useSprintWrites.test.js` mocks `@/api/sprints.js`, and resetting modules per test:
  - `reads on before the meta loads`: with `meta` null, `isUsingSprints` is true, and `setUsingSprints(false)` sends nothing.
  - `follows the meta`: with `meta.sprints` false, `isUsingSprints` is false.
  - `changes the meta before the server answers`: with a pending `updateSettings`, after `setUsingSprints(false)` the meta's `sprints` is false and `updateSettings` was called with `{ sprints: false }`.
  - `toasts the change once saved`: resolving the save toasts `Sprints turned off` with kind `success`; turning it on toasts `Sprints turned on`.
  - `puts the meta back and toasts the refusal`: `updateSettings` rejects with `Object.assign(new Error('only the machine serving this board can change its tickets'), { status: 403 })`; the meta's `sprints` is true again and a `warning` toast carries that message.
  - `saves two quick toggles in order`: from on, `setUsingSprints(false)` then `setUsingSprints(true)` before the first resolves, with the first rejected and the second resolved; the calls were `{ sprints: false }` then `{ sprints: true }`, in that order, the second sent only after the first settled, and the meta ends true with one warning toast and one `Sprints turned on`.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- useSprintsSetting` fails on the assertions against a stub `setUsingSprints` that returns `Promise.resolve()`.
- [x] **Step 3: Implement.** `web/src/api/settings.js` exports `updateSettings = (fields) => send('PATCH', '/api/v1/settings', fields)` with JSDoc mirroring `createSprint` in `web/src/api/sprints.js`. `web/src/composables/useSprintsSetting.js` keeps a module-level `queue` promise:

  ```js
  const isUsingSprints = computed(() => meta.value?.sprints !== false);
  let queue = Promise.resolve();

  const setUsingSprints = (value) => {
    if (!meta.value || value === isUsingSprints.value) return queue;
    const before = isUsingSprints.value;
    meta.value.sprints = value;
    queue = queue.then(async () => {
      try {
        await updateSettings({ sprints: value });
        toast(value ? 'Sprints turned on' : 'Sprints turned off');
      } catch (e) {
        if (meta.value) meta.value.sprints = before;
        toast(e.message, 'warning');
      }
    });
    return queue;
  };
  ```

  The file's header comment says the setting is the project's, saved by the server in `config.yml`, and that a toggle changes the meta at once so this board follows before the server answers.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test -- useSprintsSetting`.
- [x] **Step 5: Commit.** `feat(web): change the project's sprints setting from the board`

### Task 7: The Project section in the Settings modal

**Kind:** peripheral (markup over `useSprintsSetting`)
**Breaking cases:** the read-only board (targets a switch that stays enabled); Space on the focused switch (targets focus lost after the save); both become User Testing Guide steps

**Files:**

- Modify: `web/src/components/settings/SettingsModal.vue`
- Test: `web/tests/SettingsModal.test.js`

**Interfaces:**

- Consumes: `useSprintsSetting() => { isUsingSprints: ComputedRef<boolean>, setUsingSprints: (value: boolean) => Promise<void> }`; `useMeta() => { meta, canWrite: ComputedRef<boolean> }`; `SettingsSection` props `title: string`, `text: string` and slot `text`; `SettingsCard` prop `title: string`; `Switch` model `Boolean`, props `label`, `hint`, `disabled`.

- [x] **Step 1: Write the tests** in `web/tests/SettingsModal.test.js`, a new `describe('SettingsModal Project section')` using the file's `mount(meta)`:
  - `orders the sections Appearance, Board, Project, This board`: the `h3` texts of `section[data-component="SettingsSection"]` read `Appearance`, `Board`, `Project`, `This board`.
  - `shows the copy`: the Project section's text reads `Kept in .diskette/config.yml with the project.`, its card title `Sprints`, the switch's label `Use sprints`, and the switch input's `aria-describedby` resolves to an element reading `View and manage the sprints for the tickets.`
  - `shows the project's state`: with `{ ..., sprints: false, can_write: true }` the switch input is unchecked and enabled.
  - `is disabled on a read-only board`: with `can_write: false` the switch input is disabled and shows the meta's state.
- [x] **Step 2: Implement.** In `SettingsModal.vue`, import `useSprintsSetting` and take `canWrite` from `useMeta`; between the Board section and the This board section add:

  ```
  SettingsSection (title "Project")
    #text: Kept in <code.settings-modal-code>.diskette/config.yml</code> with the project.
    SettingsCard (title "Sprints")
      Switch (:model-value isUsingSprints, @update:model-value setUsingSprints, label "Use sprints", hint "View and manage the sprints for the tickets.", :disabled !canWrite)
  ```

  Update the file's header comment to name the project's sprints setting. Apply any spacing the approved mockup changed through the existing containers' props.
- [x] **Step 3: Run the tests and lint.** `npm --prefix web test` and `npm --prefix web run lint` pass.
- [x] **Step 4: Check it in a real browser** at 1440 px and 390 px, light and dark: hover and keyboard focus on the switch, Space toggles it and focus stays, the toast appears, no sideways scroll at 390 px; compare with the approved mockup.
- [x] **Step 5: Commit.** `feat(web): add the Use sprints switch to Settings`

### Testing

- [x] **Unit** · `web/tests/useSprintsSetting.test.js`: on before the meta loads and no request; follows the meta; changes the meta before the answer; toasts `Sprints turned off` and `Sprints turned on`; puts the meta back with a `warning` toast of the server's message; two quick toggles saved in order with the first refused.
- [x] **Feature** · `web/tests/SettingsModal.test.js`: section order Appearance, Board, Project, This board; the copy and the switch's description; the state from the meta; disabled when `can_write` is false.
- [x] **Verification** · Spec VP-5 (use the `verification` skill). Driven 2026-11-24 in headless Chrome by the Task 7 and review-fix browser checks and the User Testing Guide rehearsal. AC-18: pass (VP-5). AC-19: pass (VP-5). AC-20: pass (VP-5). AC-21: pass (VP-5). AC-22: pass (VP-5). AC-23: pass, refused save ends on the saved value (VP-5). AC-24: pass, toast "Cannot reach the server." (VP-5). AC-25: pass by `web/tests/SettingsModal.test.js`, read-only state not driven in a browser (VP-5). AC-26: pass, focus kept after Space (VP-5). AC-27: pass at 390 px, no sideways scroll (VP-5). AC-28: pass for the label (12.63:1 light, 13.63:1 dark) and hint (5.92:1, 5.85:1); the section text uses `--text-dim`, the token of every other section text (VP-5). AC-31: pass by `web/tests/useSprintsSetting.test.js` and the two-click browser check (VP-5).

##### Manual *(covers VP-5)*

1. Build the web board and the binary:

   ```
   npm --prefix web run build
   go build -o /tmp/claude-1000/dk185/diskette ./cmd/diskette
   ```

2. Make a scratch project: `rm -rf /tmp/claude-1000/dk185/proj`, `mkdir -p /tmp/claude-1000/dk185/proj`, `cd /tmp/claude-1000/dk185/proj`, `git init -q`, `/tmp/claude-1000/dk185/diskette init --key ABC`.
3. Start the board in the foreground: `/tmp/claude-1000/dk185/diskette serve --port 7785`, and open http://127.0.0.1:7785 at 1440 px.
4. Open Settings (the gear in the app bar). Expect the Project section between Board and This board with the mockup's copy, and the switch on.
5. Press Tab until the "Use sprints" switch has the focus ring, then Space. Expect the switch off at once, the toast `Sprints turned off`, focus still on the switch, and `grep sprints /tmp/claude-1000/dk185/proj/.diskette/config.yml` printing `sprints: false`.
6. Click the switch. Expect it on and the toast `Sprints turned on`.
7. Stop the server with Ctrl+C, then click the switch. Expect it to go back on, and a warning toast `Cannot reach the server.`
8. Start the server again; set the browser to 390 px and the dark theme; reopen Settings. Expect no sideways scroll, the hint wrapped under the label, and readable text.
9. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/claude-1000/dk185`.

## Phase 4: Hide the sprint UI

With sprints off, the web board hides Planning, the app bar's sprint chip, the Sprint filter, column and sort, the Done column's sprint choice, the cards' sprint codes and the ticket's Sprint field. Phases 1 to 3 are built; the spec's 2026-11-25 amendments define this phase. Each part reads `isUsingSprints` from `web/src/composables/useSprintsSetting.js`, true until the meta loads. No task adds a CSS class, a lint suppression or a rule exception.

### Task 8: Planning, the key rows and the app bar chip

**Kind:** core (the key dispatch and the redirect decide what a keypress and an address do)
**Breaking cases:** sprints turned off while the Planning page is open at `/planning/ABC-0001` (targets a redirect that runs only when the page loads, and a redirect that drops the ticket code: the address must become `/board/ABC-0001`); G then P and S pressed once with sprints off and again after they are turned on (targets a dispatch that reads the flag once at mount, and stays blocked, or stays open, after the toggle)

**Files:**

- Modify: `web/src/composables/useShortcutTable.js`, `web/src/components/shortcuts/ShortcutsModal.vue`, `web/src/composables/useShortcuts.js`, `web/src/composables/useDrawerShortcuts.js`, `web/src/composables/useCommands.js`, `web/src/components/sidebar/Sidebar.vue`, `web/src/pages/planning/[code].vue`, `web/src/layouts/default.vue`
- Create: `web/tests/PlanningPage.test.js`
- Test: `web/tests/useShortcutTable.test.js`, `web/tests/useShortcutsGo.test.js`, `web/tests/useDrawerShortcuts.test.js`, `web/tests/useCommands.test.js`, `web/tests/Sidebar.test.js`, `web/tests/PlanningPage.test.js`

**Interfaces:**

- Consumes: `useSprintsSetting() => { isUsingSprints: ComputedRef<boolean>, setUsingSprints: (isOn: boolean) => Promise<void> }` from `@/composables/useSprintsSetting.js`; `useRouter() => { replace: (to: string) => Promise<void> }` and `useRoute() => { params: { code?: string } }` from `vue-router`; `useMeta() => { meta: Ref<Meta | null>, canWrite: ComputedRef<boolean> }`.
- Produces:
  - `visibleGroups(canWrite: boolean, isUsingSprints?: boolean) => Array<{ scope: string, title: string, rows: object[] }>` in `useShortcutTable()`, with `isUsingSprints` defaulting to `true`; with `false` it drops the `Open Planning` row, the `planning` group and the drawer's `Change the sprint` row.
  - Rows `{ keys: ['G','then','P'], ..., sprint: true }` and `{ keys: ['S'], label: 'Change the sprint', ..., write: true, sprint: true }`, and the group `{ scope: 'planning', title: 'On the Planning page', sprint: true, rows: [...] }`.
  - `findRow(scope: string, e: KeyboardEvent) => object | undefined`, `startsSequence(e)` and `findSequence(e)` unchanged.

- [x] **Step 1: Write the tests.**
  - `web/tests/useShortcutTable.test.js`:
    - `leaves out the sprint rows while sprints are off`: `visibleGroups(true, false).map((g) => g.title)` equals `['On the board', 'Go to', 'In the ticket drawer']`; the `Go to` rows read `['Open Tickets', 'Open the board']`; the drawer rows do not contain `Change the sprint`.
    - `keeps every row with sprints on or no second argument`: `visibleGroups(true)` and `visibleGroups(true, true)` have the four titles of today, 17 drawer rows and the `On the Planning page` group at index 2.
    - `drops write rows and sprint rows together`: `visibleGroups(false, false)` has no `Change the sprint` and no `On the Planning page`.
  - `web/tests/useShortcutsGo.test.js`, with `mount({ sprints })` setting `meta.sprints`:
    - `does not open Planning on G then P while sprints are off`: with `sprints: false`, `press('g')` then `press('p')` leaves `push` uncalled; `press('g')` then `press('b')` still calls `push('/board')`.
    - `does not plan a sprint on N while sprints are off`: with `sprints: false` and path `/planning`, `press('n')` leaves the overlay's `active` null.
    - `opens Planning again once sprints are on`: after the first test's presses, set `meta.value.sprints = true`; `press('g')` then `press('p')` calls `push('/planning')`.
  - `web/tests/useDrawerShortcuts.test.js`, beside its existing S case:
    - `does nothing on S while sprints are off`: with `meta.sprints` false, pressing `s` leaves the `crumbs.open` spy uncalled while pressing `e` still calls `description.edit`; with `meta.sprints` set true, `s` calls `crumbs.open('sprint')`.
  - `web/tests/useCommands.test.js`, with `commands({ sprints = true })` setting `meta.sprints`:
    - `leaves out Go to Planning while sprints are off`: `find(list, 'Go to Planning')` is undefined, and `Go to the board` and `Go to Tickets` stay, in that order.
    - `lists Go to Planning while the meta has not loaded`: with `useMeta().meta.value = null`, the list holds `Go to Planning`.
  - `web/tests/Sidebar.test.js`, with `mount(path, { sprints })` setting `meta.sprints`:
    - `leaves out the Planning row while sprints are off`: the nav's links equal `['/board', '/tickets']`.
    - `shows the Planning row with sprints on`: the existing links test, unchanged, passes with `sprints: true`.
  - `web/tests/PlanningPage.test.js`: mock `vue-router` as `Sidebar.test.js` does, with a reactive `route` (`{ path, params }`) and `useRouter: () => ({ replace })`; mock `@/composables/useRecentRecorder.js` to a no-op and stub `@/components/planning/PlanningMainWindow.vue` to an empty component. Mount `@/pages/planning/[code].vue`, each test after `vi.resetModules()`:
    - `replaces /planning with /board while sprints are off`: `meta.sprints` false, `params` `{}`: `replace` called once with `'/board'`.
    - `keeps the ticket code`: `params` `{ code: 'ABC-0001' }`: `replace` called with `'/board/ABC-0001'`.
    - `leaves the page alone with sprints on`: `replace` not called.
    - `leaves the page alone before the meta loads`: `meta` null: `replace` not called.
    - `redirects when sprints are turned off while the page is open`: mount with `meta.sprints` true and `params` `{ code: 'ABC-0001' }`, set `meta.value.sprints = false`, `await nextTick()`: `replace` called once with `'/board/ABC-0001'`.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- useShortcutTable useShortcutsGo useDrawerShortcuts useCommands Sidebar PlanningPage` fails on the assertions: the sprint rows are still listed, `push('/planning')` is still called, `replace` is never called. The `leaves the page alone` and `with sprints on` tests pass before and after, as the control cases.
- [x] **Step 3: Implement.**
  - `useShortcutTable.js`: add `sprint: true` to the three rows and the group named under Interfaces; `visibleGroups` becomes:

    ```js
    const visibleGroups = (canWrite, isUsingSprints = true) =>
      GROUPS.filter((g) => isUsingSprints || !g.sprint)
        .map((g) => ({
          ...g,
          rows: g.rows.filter((r) => (canWrite || !r.write) && (isUsingSprints || !r.sprint)),
        }))
        .filter((g) => g.rows.length);
    ```

    The header comment says a row or group with `sprint: true` is left out while the project uses no sprints, and the `@returns` type gains the parameter.
  - `ShortcutsModal.vue`: import `useSprintsSetting`, take `isUsingSprints`, and pass it as the second argument.
  - `useShortcuts.js`: take `isUsingSprints` from `useSprintsSetting()`. In `onKey`, the sequence block runs `actions[go.action]()` only when `go && !(go.sprint && !isUsingSprints.value)`, and `const plan = isUsingSprints.value ? findRow('planning', e) : undefined;`.
  - `useDrawerShortcuts.js`: the guard line under Code grounding.
  - `useCommands.js`: the `Go to Planning` object is spread into `list` as `...(isUsingSprints.value ? [{ ... }] : [])` at its current place, reading `isUsingSprints` inside the `commands` computed so a toggle rebuilds the list.
  - `Sidebar.vue`: `v-if="isUsingSprints"` on the Planning `NavRow`.
  - `usePlanningRedirect.js` (new): a module-level `scope`, a `wire(router, route)` that watches `[isUsingSprints, view]` with `immediate: true` and calls `router.replace` with `/board/` and the ticket code, or `/board` with no code, only while `view` is `planning`, and an exported `usePlanningRedirect()` whose first call captures the router and the route and runs `wire` in `effectScope(true)`. `[code].vue` imports it and calls it, because `local/no-littering` refuses a watcher in the page's `<script setup>`. Only the path is replaced; any query on the Planning address is dropped.
  - `layouts/default.vue`: import `useSprintsSetting`, take `isUsingSprints`, and write `<SprintChip v-if="isUsingSprints" />`.
- [x] **Step 4: Run them, watch them pass.** The same `npm --prefix web test -- ...` command, then `npm --prefix web test` and `npm --prefix web run lint`.
- [x] **Step 5: Check it in a real browser** on a scratch project with sprints off: the sidebar, the app bar and the Keyboard shortcuts modal, and `/planning/ABC-0001` replaced by `/board/ABC-0001`; the Phase 4 Manual lists the checks.
- [x] **Step 6: Commit.** Stage by path; the working tree holds an unrelated `.diskette/config.yml` change that must stay out of the commit.

  ```
  git add web/src/composables/useShortcutTable.js web/src/components/shortcuts/ShortcutsModal.vue web/src/composables/useShortcuts.js web/src/composables/useDrawerShortcuts.js web/src/composables/useCommands.js web/src/components/sidebar/Sidebar.vue 'web/src/pages/planning/[code].vue' web/src/layouts/default.vue
  git add web/tests/useShortcutTable.test.js web/tests/useShortcutsGo.test.js web/tests/useDrawerShortcuts.test.js web/tests/useCommands.test.js web/tests/Sidebar.test.js web/tests/PlanningPage.test.js
  git commit -m 'feat(web): hide Planning and its keys while sprints are off'
  ```

### Task 9: The filters, the Tickets page column and sort, and the Done column

**Kind:** core (what filters and sorts the board applies, and which tickets the Done column shows)
**Breaking cases:** a Sprint filter stored in this browser and restored when the module loads, before the meta answers, then cleared once the meta says sprints are off (targets a clear that runs only at load, and a filter left hiding tickets behind a menu that is gone); sprints turned off and on again with the Done column set to Active sprint (targets a source that overwrites the stored choice, so the column comes back as Last 14 days); a Tickets page sorted by sprint when sprints go off (targets a sort the menu can no longer show)

**Files:**

- Modify: `web/src/composables/useBoardView.js`, `web/src/composables/useBoardFilters.js`, `web/src/composables/useTicketsView.js`, `web/src/components/tickets/TicketsTable.vue`, `web/src/composables/useDoneWindow.js`, `web/src/components/settings/SettingsModal.vue`
- Create: `web/tests/useBoardFilters.test.js`
- Test: `web/tests/useBoardViewRestore.test.js`, `web/tests/useBoardFilters.test.js`, `web/tests/useTicketsView.test.js`, `web/tests/TicketsMainWindow.test.js`, `web/tests/useDoneWindow.test.js`, `web/tests/SettingsModal.test.js`

**Interfaces:**

- Consumes: `useSprintsSetting() => { isUsingSprints: ComputedRef<boolean>, setUsingSprints: (isOn: boolean) => Promise<void> }`; `buildMenus(tickets: object[], filters: Record<string, string[]>, keys: ('type' | 'priority' | 'assignee' | 'label' | 'sprint' | 'column')[], options?: { columns?: string[] }) => FilterMenu[]` from `useFilterMenus()`; `useMeta() => { meta: Ref<Meta | null> }`.
- Produces (no signature changes; the results change):
  - `useBoardView().filters.sprint` is `[]` while sprints are off, whatever the address or storage gave.
  - `useBoardFilters().menus` has no entry with `key === 'sprint'` while sprints are off.
  - `useTicketsView().menus` has no `sprint` entry, `sortItems` has no row with `key === 'sprint'`, `filters.sprint` is `[]` and `sortBy` is `[{ key: 'updated', order: 'desc' }]` when it held `sprint`, all while sprints are off.
  - `useDoneWindow().source` is `'days'` while sprints are off; `setting` is unchanged.

- [x] **Step 1: Write the tests.**
  - `web/tests/useBoardViewRestore.test.js` (it reloads the module with storage set; add `sprints` handling through `useMeta().meta.value`):
    - `clears a restored sprint filter once the meta says sprints are off`: storage `diskette.board.view` holds `filters.sprint` `['SPRINT-0001']` and `['bug']` for `type`. After the load with `meta` null, `filters.sprint` is `['SPRINT-0001']`. Set `meta.value = { sprints: false }`, `await nextTick()`: `filters.sprint` is `[]`, `filters.type` is still `['bug']`, and storage no longer holds the sprint.
    - `clears a sprint filter set while sprints are off`: with the meta off, `filters.sprint = ['SPRINT-0002']`, `await nextTick()`: `[]`.
    - `keeps the filter while the meta has not loaded or sprints are on`: with `meta` null, then with `{ sprints: true }`, `filters.sprint` stays `['SPRINT-0001']`.
    - `leaves the cleared filter cleared when sprints are turned on again`: after the first test, set `meta.value.sprints = true`: `filters.sprint` is `[]`.
  - `web/tests/useBoardFilters.test.js`, with tickets that carry sprints `SPRINT-0001` and none:
    - `offers the Sprint menu with sprints on`: the menu keys are `['type', 'priority', 'assignee', 'label', 'sprint']`.
    - `leaves the Sprint menu out while sprints are off`: with `meta.sprints` false the keys are `['type', 'priority', 'assignee', 'label']`.
    - `offers the Sprint menu before the meta loads`: with `meta` null the keys include `sprint`.
  - `web/tests/useTicketsView.test.js` (module reloaded per test with storage set, as the file does):
    - `leaves the Sprint menu and sort row out while sprints are off`: menu keys are `['type', 'priority', 'assignee', 'label', 'column']` and `sortItems` rows' keys do not include `sprint`; with sprints on both include it.
    - `clears a stored sprint filter once the meta says sprints are off`: storage `diskette.tickets.view` with `filters.sprint` `['SPRINT-0001']`; after the meta turns off and a tick, `filters.sprint` is `[]` and `anyMenuFilter` is false.
    - `replaces a sort by sprint with the default sort`: storage with `sortBy` `[{ key: 'sprint', order: 'asc' }]`; after the meta turns off and a tick, `sortBy.value` equals `[{ key: 'updated', order: 'desc' }]`; a stored sort by `code` stays `[{ key: 'code', order: 'asc' }]`.
    - `says the sort without throwing while sprints are off`: `sortSaid.value` is `Sorted by Updated, descending` after the replacement.
  - `web/tests/TicketsMainWindow.test.js`: `has no Sprint column while sprints are off`: with `meta.sprints` false the header cells' text does not include `Sprint`; with sprints on it does.
  - `web/tests/useDoneWindow.test.js`, with `load(sprints, meta)` setting `useMeta().meta.value`:
    - `shows the last 14 days while sprints are off`: an active sprint `{ state: 'active', start: '2026-11-01' }`, storage `sprint`, `meta.sprints` false: `source.value` is `'days'` and `windowStart(now)` equals `now - 14 * 86400000`.
    - `keeps the stored choice while sprints are off and after they are back on`: in the same state `setting.value` is `'sprint'`, `localStorage.getItem('diskette.board.done')` is still `'sprint'` after a tick; after `meta.value.sprints = true`, `source.value` is `'sprint'`.
    - `follows the sprint while the meta has not loaded`: `meta` null gives `'sprint'`.
  - `web/tests/SettingsModal.test.js`: `leaves the Done column choice out while sprints are off`: with `sprints: false` the modal has no text `Done column` and still has the Epics card's `Show epics on the board`; with `sprints: true` it has `Done column`.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- useBoardViewRestore useBoardFilters useTicketsView TicketsMainWindow useDoneWindow SettingsModal` fails on the assertions: the sprint filter stays, the Sprint menu and sort row are listed, `source` stays `'sprint'`, the Done column text is present. The `with sprints on` and `before the meta loads` cases pass before and after, as the control cases.
- [x] **Step 3: Implement.**
  - `useBoardView.js`: import `useSprintsSetting`, take `isUsingSprints` at module level beside `useMeta`, and add the filter watcher given under Code grounding to `wire()`.
  - `useBoardFilters.js`: `const keys = computed(() => (isUsingSprints.value ? ['type', 'priority', 'assignee', 'label', 'sprint'] : ['type', 'priority', 'assignee', 'label']));` and `menus` passes `keys.value`. Update the `menus` JSDoc sentence.
  - `useTicketsView.js`: add `menuKeys` and `sortFields`, use them in `menus` and `sortItems`, and add the two watchers given under Code grounding to `wire()`.
  - `useTicketsTable.js` and `TicketsTable.vue`: `useTicketsTable(table, allHeaders)` returns `headers`, `computed(() => (isUsingSprints.value ? allHeaders : allHeaders.filter((h) => h.key !== 'sprint')))`, and the table calls `useTicketsTable(table, HEADERS)` and binds `:headers="headers"`; the `HEADERS` array and its JSDoc type stay. A computed with a callback in the component is refused by `local/no-littering`, so the headers join the table's own composable.
  - `useDoneWindow.js`: `const source = computed(() => (isUsingSprints.value && setting.value === 'sprint' && active.value?.start ? 'sprint' : 'days'));`. The header comment says the choice is ignored while the project uses no sprints and kept for when they come back.
  - `SettingsModal.vue`: `v-if="isUsingSprints"` on the Done column `SettingsCard`; update the file's header comment to say the card shows only while sprints are on.
- [x] **Step 4: Run them, watch them pass.** The same command, then `npm --prefix web test` and `npm --prefix web run lint`.
- [x] **Step 5: Check it in a real browser** on a scratch project with sprints off: a stored Sprint filter and a sprint sort cleared on load, the Done column showing the last 14 days, and the Done column choice back on after turning sprints on.
- [x] **Step 6: Commit.**

  ```
  git add web/src/composables/useBoardView.js web/src/composables/useBoardFilters.js web/src/composables/useTicketsView.js web/src/components/tickets/TicketsTable.vue web/src/composables/useDoneWindow.js web/src/components/settings/SettingsModal.vue
  git add web/tests/useBoardViewRestore.test.js web/tests/useBoardFilters.test.js web/tests/useTicketsView.test.js web/tests/TicketsMainWindow.test.js web/tests/useDoneWindow.test.js web/tests/SettingsModal.test.js
  git commit -m 'feat(web): hide sprint filters and the Done sprint choice while sprints are off'
  ```

### Task 10: The drawer's Sprint crumb, the New ticket field and the card's sprint code

**Kind:** peripheral (markup that reads `isUsingSprints`; the key and filter logic are in Tasks 8 and 9)
**Breaking cases:** a ticket with a sprint opened in the drawer while sprints are off (targets a Sprint crumb left behind, or a crumb removed with both chevrons so Epic and the code run together); `open('sprint')` called while the crumb is not rendered (targets a throw from the missing chip); the New ticket modal with sprints off (targets a lone Points field squeezed into half a row)

**Files:**

- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue`, `web/src/components/board/NewTicketModal.vue`, `web/src/components/board/KanbanCard.vue`
- Test: `web/tests/TicketBreadcrumbs.test.js`, `web/tests/NewTicketModal.test.js`, `web/tests/KanbanCard.test.js`

**Interfaces:**

- Consumes: `useSprintsSetting() => { isUsingSprints: ComputedRef<boolean>, setUsingSprints: (isOn: boolean) => Promise<void> }`; `open(crumb: string) => void` exposed by `TicketBreadcrumbs.vue` through `useTicketBreadcrumbs`.
- Produces: no new names. `TicketBreadcrumbs.vue` renders no Sprint crumb and one separator fewer while sprints are off; `NewTicketModal.vue`'s `rows` has `[{ field: 'points' }]` as its third row; `KanbanCard.vue` renders no `.kanban-card-sprint` while sprints are off.

- [x] **Step 1: Write the tests.** Covered by: the three test files below and User Testing Guide steps 17, 20 and 21.
  - `web/tests/TicketBreadcrumbs.test.js`, beside its sprint cases:
    - `leaves the Sprint crumb out while sprints are off`: a ticket with `sprint: 'SPRINT-0004'` and `meta.sprints` false renders no text `SPRINT-0004` and no `No sprint`, and still renders the Epic crumb and the ticket code.
    - `keeps one separator between the Epic crumb and the code`: with sprints off the nav has one `li.ticket-breadcrumbs-separator`; with sprints on it has two.
    - `opens nothing for the sprint crumb while sprints are off`: calling the exposed `open('sprint')` does not throw and opens no menu.
  - `web/tests/NewTicketModal.test.js`:
    - `leaves the Sprint field out while sprints are off`: with `meta.sprints` false the modal has no label `Sprint`, and still has `Points` and `Epic`; with sprints on it has `Sprint`.
  - `web/tests/KanbanCard.test.js`:
    - `shows the sprint code with sprints on`: a ticket with `sprint: 'SPRINT-0001'` shows `SPRINT-0001`.
    - `leaves the sprint code out while sprints are off`: the same ticket with `meta.sprints` false shows no `SPRINT-0001` and no `.kanban-card-sprint`.
- [x] **Step 2: Implement.**
  - `TicketBreadcrumbs.vue`: import `useSprintsSetting`, take `isUsingSprints`, and wrap the Sprint crumb's `Flex tag="li"` and the separator `li` that follows it in `<template v-if="isUsingSprints">`, inside the existing `<template v-if="!isEpic">`. Update the header comment: the Sprint crumb shows only while the project uses sprints.
  - `NewTicketModal.vue`: the points row spread given under Code grounding.
  - `KanbanCard.vue`: `v-if="ticket.sprint && isUsingSprints"`.
- [x] **Step 3: Run the tests and lint.** `npm --prefix web test -- TicketBreadcrumbs NewTicketModal KanbanCard`, then `npm --prefix web test` and `npm --prefix web run lint`.
- [x] **Step 4: Check it in a real browser** at 1440 px and 390 px, light and dark, with sprints off: the drawer's breadcrumbs (Epic, one chevron, code), the New ticket modal (Points on its own row, no sideways scroll at 390 px) and a card of a ticket in a sprint.
- [x] **Step 5: Commit.**

  ```
  git add web/src/components/ticket/TicketBreadcrumbs.vue web/src/components/board/NewTicketModal.vue web/src/components/board/KanbanCard.vue
  git add web/tests/TicketBreadcrumbs.test.js web/tests/NewTicketModal.test.js web/tests/KanbanCard.test.js
  git commit -m 'feat(web): hide the Sprint field and the card sprint code while sprints are off'
  ```

### Task 11: README

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: documentation only.

**Files:**

- Modify: `README.md`

- [x] **Step 1: Add a second paragraph** to the `## Configuration` section, after the paragraph that names `sprints: false` and before `## Building`:

  ```markdown
  While sprints are off, the web board hides its sprint UI: the Planning page with its sidebar row, G then P and the command palette's Go to Planning, the app bar's sprint chip, the Sprint filter, column and sort, the Done column's sprint choice, the sprint code on cards, and the ticket's Sprint field. A `/planning` address opens the board. Sprints, their files and the sprint commands are unchanged, and turning sprints back on shows every part again, with the Done column choice as it was.
  ```

- [x] **Step 2: Commit.**

  ```
  git add README.md
  git commit -m 'docs: name the board parts that hide while sprints are off'
  ```

### Task 12: Wording that names Planning follows the setting

**Kind:** peripheral (copy that reads `isUsingSprints`)

**Breaking cases:** the board's rank sort or one of its two messages left saying "Planning order" while sprints are off; the shortcuts list still naming the Planning page in the filter rows; the Epics hint still naming the Planning page; a label that stays changed once sprints are turned back on; the Planning page's own sort label changed by mistake.

**Files:**

- Modify: `web/src/composables/useShortcutTable.js`, `web/src/composables/useBoardSort.js`, `web/src/composables/useLaneSortable.js`, `web/src/composables/useCardMoveKeys.js`, `web/src/composables/useTicketContextMenu.js`, `web/src/components/settings/SettingsModal.vue`
- Test: `web/tests/useShortcutTable.test.js`, `web/tests/ShortcutsModal.test.js`, `web/tests/useBoardViewManual.test.js`, `web/tests/useLaneSortable.test.js`, `web/tests/useCardMoveKeys.test.js`, `web/tests/useTicketContextMenu.test.js`, `web/tests/SettingsModal.test.js`

- [x] **Step 1: Write the tests.** Each states the sprints-off wording and the sprints-on wording.
- [x] **Step 2: Run them, watch them fail.** With the source changes stashed, seven tests fail on their assertions.
- [x] **Step 3: Implement.** `offLabel` on the two filter rows and its swap in `visibleGroups`; `orderName` in `useBoardSort` used by the three other places; the Epics hint switched on `isUsingSprints`.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test`, `npm --prefix web run lint` and `npm --prefix web run lint:rules`.
- [x] **Step 5: Check it in a real browser** on a scratch project with sprints off and on: the Keyboard shortcuts modal, the board's sort menu and a drag in Priority sort, and the Settings modal.
- [x] **Step 6: Commit.**

  ```
  git commit -m 'feat(web): name the board and Tickets page, not Planning, while sprints are off'
  ```

### Testing

- [x] **Unit** · `web/tests/useShortcutTable.test.js`: `visibleGroups(true, false)` drops the Open Planning row, the On the Planning page group and Change the sprint, and the default keeps all. `web/tests/useBoardViewRestore.test.js`: a stored Sprint filter survives the load with no meta, is cleared once `meta.sprints` is false, and is not restored when sprints come back. `web/tests/useTicketsView.test.js`: no Sprint menu key or sort row while off, a stored sprint filter cleared, a sort by sprint replaced by `[{ key: 'updated', order: 'desc' }]`, a sort by code kept. `web/tests/useDoneWindow.test.js`: `source` is `days` while off with `setting` and storage still `sprint`, and `sprint` again once on. `web/tests/useBoardFilters.test.js`: the Sprint menu is absent only while off.
- [x] **Feature** · `web/tests/useShortcutsGo.test.js`: G then P and N on `/planning` do nothing while off and work again once on. `web/tests/useDrawerShortcuts.test.js`: S does nothing while off and E still works. `web/tests/PlanningPage.test.js`: `/planning` becomes `/board`, `/planning/ABC-0001` becomes `/board/ABC-0001`, including when sprints are turned off while the page is open, and nothing happens with sprints on or before the meta loads. `web/tests/Sidebar.test.js`, `web/tests/useCommands.test.js`, `web/tests/SettingsModal.test.js`, `web/tests/TicketsMainWindow.test.js`, `web/tests/TicketBreadcrumbs.test.js`, `web/tests/NewTicketModal.test.js`, `web/tests/KanbanCard.test.js`: each part is absent while off and present with sprints on or with no meta.
- [x] **Verification** · Spec VP-6 (use the `verification` skill). Tick only after its Verified when holds: `npm --prefix web test` and `npm --prefix web run lint` pass, and the browser pass below shows each expectation at both widths and in both themes.
  - Verified 2026-11-25: `npm --prefix web test` 194 files and 2072 tests, `lint` and `lint:rules` exit 0, `go test ./...` exit 0, both builds exit 0. The Manual was driven in a browser at 1398 px and 390 px (390 px in dark only), light and dark (progress/phase-4-manual.md); the wording (AC-50 to AC-52) was checked in a browser with sprints off and on (progress/fix-4-report.md).
  - AC-30, AC-32 to AC-48: pass (VP-6). AC-49: pass by unit test (VP-6); a meta that has not loaded cannot be held in a browser. AC-50, AC-51, AC-52: pass (VP-6).

##### Manual *(covers VP-6)*

1. Build the web board and the binary:

   ```
   cd /storage/development/lioneil/diskette
   npm --prefix web run build
   go build -o /tmp/claude-1000/dk185/diskette ./cmd/diskette
   ```

2. Make a scratch project with an active sprint holding four tickets, one of them done long before the last 14 days:

   ```
   rm -rf /tmp/claude-1000/dk185/proj
   mkdir -p /tmp/claude-1000/dk185/proj
   cd /tmp/claude-1000/dk185/proj
   git init -q
   git config user.email ada@example.com
   git config user.name 'Ada Lovelace'
   /tmp/claude-1000/dk185/diskette init --key ABC
   /tmp/claude-1000/dk185/diskette new 'Cache the config' --points 3
   /tmp/claude-1000/dk185/diskette new 'Fix the parser' --points 5
   /tmp/claude-1000/dk185/diskette new 'Ship the report' --points 2
   /tmp/claude-1000/dk185/diskette new 'Tidy the docs' --points 1
   /tmp/claude-1000/dk185/diskette sprint new 'Checkout polish'
   /tmp/claude-1000/dk185/diskette sprint add SPRINT-0001 ABC-0001 ABC-0002 ABC-0003
   /tmp/claude-1000/dk185/diskette sprint start SPRINT-0001
   /tmp/claude-1000/dk185/diskette move ABC-0003 done
   /tmp/claude-1000/dk185/diskette sprint edit SPRINT-0001 --start 2026-10-01
   sed -i 's/^resolved: .*/resolved: 2026-10-10T09:00:00+08:00/' "$(find docs/dev -name 'ABC-0003-*.md')"
   git add -A
   git commit -qm seed
   ```

3. Start the board in the foreground in a second shell, and open http://127.0.0.1:7785/board at 1440 px in the light theme:

   ```
   cd /tmp/claude-1000/dk185/proj
   /tmp/claude-1000/dk185/diskette serve --port 7785
   ```

4. With sprints on, set the starting state: expect the sprint chip `SPRINT-0001` in the app bar, a Planning row in the sidebar, the sprint code on the cards of ABC-0001 and ABC-0002, and ABC-0003 in the Done column. Open the Sprint filter and choose `SPRINT-0001`; expect `sprint[0]=SPRINT-0001` in the address. Open http://127.0.0.1:7785/tickets and choose Sprint in the sort menu; expect the table sorted by the Sprint column.
5. Open http://127.0.0.1:7785/planning/ABC-0001, press Ctrl+Comma, and turn "Use sprints" off. Expect the toast "Sprints turned off", the address replaced by `http://127.0.0.1:7785/board/ABC-0001` with the ticket's drawer open, and Back not returning to `/planning`. Press Esc to close the drawer and the modal.
6. On the board, expect: no Planning row in the sidebar, no sprint chip in the app bar, no Sprint menu in the filter bar and no `sprint[0]` in the address, all four tickets shown, no sprint code on any card, and the Done column without ABC-0003.
7. Open Settings: expect the Board section to hold only the Epics card, with no Done column choice, and the Project switch off. Close it.
8. Open http://127.0.0.1:7785/tickets: expect no Sprint column, no Sprint menu in the filter bar, no Sprint row in the sort menu, and the sort menu showing Updated with Descending checked.
9. Open ABC-0001 from its row: expect breadcrumbs of Epic, one chevron and the code, with no Sprint crumb. Press S; expect no menu. Press Esc.
10. Press C; expect the New ticket modal with Type, Priority, Lane, Assignee, Points and Epic, Points on its own row and no Sprint field. Press Esc.
11. Press Ctrl+Shift+P, type `Planning`; expect no Go to Planning command. Press Esc. Press `?`; expect no Open Planning row, no On the Planning page group and no Change the sprint row in the drawer group. Press Esc.
12. Press G then P on the board; expect the page to stay on `/board`. Type http://127.0.0.1:7785/planning in the address bar; expect `/board`. Type http://127.0.0.1:7785/planning/ABC-0002; expect `/board/ABC-0002` with its drawer open.
13. Narrow the window to 390 px and choose the Dark theme in Settings. Repeat the checks of steps 6, 9 and 10 and open the sidebar sheet: expect no Planning row, no sprint chip, and no sideways scroll on any of them. Return to Light, switch to 1440 px and repeat steps 6 and 8 in the dark theme.
14. Turn "Use sprints" back on in Settings. Expect the Planning row, the sprint chip, the Sprint menu in both filter bars (with nothing chosen), the sprint codes on the cards, the Sprint column and sort row on Tickets, the Sprint crumb in the drawer, the Sprint field in New ticket, and G then P opening Planning. Open Settings and expect the Done column choice on Active sprint, and ABC-0003 back in the Done column.
15. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/claude-1000/dk185`.

## User Testing Guide

*Rehearsed 2026-11-25: driven once, 3 steps corrected and re-driven.*
*Needs you: Walkthrough step 11 (a second device on your network), or nothing if you skip it.*

Setup has already been run for you; run it again only for a clean slate.

### Setup

1. Build the web board and the binary from the branch:

   ```
   cd /storage/development/lioneil/diskette
   npm --prefix web run build
   go build -o /tmp/dk185/diskette ./cmd/diskette
   ```

2. Make a scratch project with an active sprint holding three tickets, and a fourth ticket in no sprint:

   ```
   rm -rf /tmp/dk185/proj
   mkdir -p /tmp/dk185/proj
   cd /tmp/dk185/proj
   git init -q
   git config user.email ada@example.com
   git config user.name 'Ada Lovelace'
   /tmp/dk185/diskette init --key ABC
   /tmp/dk185/diskette new 'Cache the config' --points 3
   /tmp/dk185/diskette new 'Fix the parser' --points 5
   /tmp/dk185/diskette new 'Ship the report' --points 2
   /tmp/dk185/diskette new 'Tidy the docs' --points 1
   /tmp/dk185/diskette sprint new 'Checkout polish'
   /tmp/dk185/diskette sprint add SPRINT-0001 ABC-0001 ABC-0002 ABC-0003
   /tmp/dk185/diskette sprint start SPRINT-0001
   /tmp/dk185/diskette move ABC-0003 done
   ```

3. Make ABC-0003 a ticket that was done before the last 14 days but after the sprint began, then commit the seed:

   ```
   cd /tmp/dk185/proj
   /tmp/dk185/diskette sprint edit SPRINT-0001 --start 2026-10-01
   sed -i 's/^resolved: .*/resolved: 2026-10-10T09:00:00+08:00/' "$(find docs/dev -name 'ABC-0003-*.md')"
   git add -A
   git commit -qm seed
   ```

   The Done column's Active sprint window starts at the sprint's first day, 2026-10-01, so it lists ABC-0003. The Last 14 days window starts 14 days before today, so it does not.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6)*

1. Start the board in the foreground:

   ```
   cd /tmp/dk185/proj
   /tmp/dk185/diskette serve --port 7785
   ```

2. Open http://127.0.0.1:7785 and open Settings from the gear in the app bar.
3. Expect a Project section between Board and This board: "Kept in .diskette/config.yml with the project.", a Sprints card, and the "Use sprints" switch on with the hint "View and manage the sprints for the tickets." (US-1)
4. Click the switch. Expect it off at once and the toast "Sprints turned off". (US-2)
5. In a second shell, check the file and the history:

   ```
   cd /tmp/dk185/proj
   git status --short
   git diff
   ```

   Expect only `.diskette/config.yml` changed, by one added line `+sprints: false`; the sprint and ticket files are unchanged. (US-2, US-4)
6. Open `.diskette/config.yml` in an editor, add `   # kanban for now` after `sprints: false`, and save.
7. Back in Settings, press Tab until the switch has the focus ring and press Space. Expect it on, the toast "Sprints turned on", and focus still on the switch. (US-3)
8. Run `git diff` again. Expect the one line to read `+sprints: true   # kanban for now`, your comment and spacing kept. (US-4)
9. In the second shell run `/tmp/dk185/diskette sprint off`. Expect `sprints are off`. Close and reopen the board's tab, open Settings, and expect the switch off. (US-7, US-8)
10. Stop the server with Ctrl+C in its shell and click the switch. Expect the switch to stay off (it flips on for a moment and back) and a warning toast "Cannot reach the server." Start the server again with the command from step 1. (US-6)
11. Optional, on a second device: stop the server and start it with `/tmp/dk185/diskette serve --port 7785 --host 0.0.0.0`, open the LAN address it prints on a phone, and open Settings. Expect the switch disabled and showing off. (US-5)
12. In the second shell, try the agent path: `/tmp/dk185/diskette --json sprint on`. Expect `{"sprints":true}`. (US-7)
13. Check the starting state with sprints on (step 12 left them on). Open http://127.0.0.1:7785/board at 1440 px. Expect the Planning row in the sidebar, the sprint chip (a timer icon) in the app bar, `SPRINT-0001` on the cards of ABC-0001, ABC-0002 and ABC-0003, and ABC-0003 `Ship the report` in the Done column. Open Settings and expect the Done column choice on Active sprint. Close Settings. (US-14)
14. In the board's filter bar open the Sprint menu and choose `SPRINT-0001`. Expect `sprint[0]=SPRINT-0001` in the address and ABC-0004 `Tidy the docs` gone from the board.
15. Open http://127.0.0.1:7785/tickets and click the Sprint column header. Expect the table sorted by its Sprint column.
16. Open http://127.0.0.1:7785/planning/ABC-0001, press Ctrl+Comma and turn "Use sprints" off. Expect the toast "Sprints turned off", the address replaced by `http://127.0.0.1:7785/board/ABC-0001` with ABC-0001's drawer open, and the browser's Back button not returning to `/planning`. Press Esc to close the drawer and the modal. (US-10)
17. On the board, expect no Planning row in the sidebar, no sprint chip in the app bar, no Sprint menu in the filter bar, no `sprint[0]` in the address, all four tickets shown, no sprint code on any card, and the Done column without ABC-0003. (US-10, US-11, US-12)
18. Open Settings. Expect the Board section to hold only the Epics card, with no Done column choice, the Epics switch's hint reading "The Tickets page lists every epic.", and the Project switch off. Close it. (US-10, US-12)
19. Open http://127.0.0.1:7785/tickets. Expect no Sprint column, no Sprint menu in the filter bar, and the table sorted by its Updated column, newest first. (US-12)
20. Open ABC-0001 from its row. Expect breadcrumbs of Epic: none, one chevron and the code `ABC-0001`, with no Sprint crumb. Press S and expect no menu. Press Esc. (US-13)
21. Press C. Expect the New ticket modal to hold Type, Priority, Lane, Assignee, Points and Epic, with Points on its own row and no Sprint field. Press Esc. (US-13)
22. Press Ctrl+Shift+P and type `Planning`. Expect no Go to Planning command. Press Esc, then press `?`. Expect no Open Planning row, no On the Planning page group, no Change the sprint row in the In the ticket drawer group, the `/` row reading "Filter the board or the Tickets page" and the Esc row reading "Clear the filter on the board or the Tickets page". Press Esc. (US-10, US-13)
23. On the board press G, then P. Expect the page to stay on `/board`. Open the board's sort menu and expect its first row to read Board order. Choose Priority, then drag a card up within its lane, and expect the card to stay put and the toast "Switch to Board order to reorder". Open the sort menu and choose Board order again. (US-10)
24. Type http://127.0.0.1:7785/planning in the address bar and expect `/board`. Type http://127.0.0.1:7785/planning/ABC-0002 and expect `/board/ABC-0002` with its drawer open. (US-10)
25. Narrow the window to 390 px, open Settings, choose the Dark theme and close it. Open the sidebar and expect no Planning row, no sprint chip in the app bar, and no sideways scroll on the board, the Tickets page, a ticket's drawer or the New ticket modal. On the Tickets page open Filter and sort, then Sort, and expect no Sprint row, with Updated and Descending checked. Choose the Light theme again and return to 1440 px.
26. Open Settings and turn "Use sprints" on. Expect the toast "Sprints turned on", then the Planning row, the sprint chip, the Sprint menu in the board's and the Tickets page's filter bars with nothing chosen, the sprint codes on the cards, the Sprint column and sort row on Tickets, the Sprint crumb in a ticket's drawer, the Sprint field in New ticket, the board's sort menu reading Planning order, and G then P opening Planning. Open Settings again and expect the Done column choice on Active sprint, the Epics hint reading "The Planning page's Epics card lists every epic.", and ABC-0003 back in the Done column. (US-14)
27. Stop the server with Ctrl+C.

### Cleanup

1. Remove the scratch project and binary:

   ```
   rm -rf /tmp/dk185
   ```
