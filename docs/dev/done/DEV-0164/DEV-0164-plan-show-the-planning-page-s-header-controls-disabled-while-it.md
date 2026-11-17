# Show the Planning page's header controls disabled while it has no sprints

**Expected.** DEV-0130 AC-43: while the Planning page has no sprints or cannot load, its header shall show the search field (with its Clear search button), the filter menus (the Filter and sort button on a phone), Clear while a kept filter has a choice, and the sort button in their usual places, disabled, and the Epics button in its place, enabled while the page has no sprints (the Epics card still lists the epics) and disabled while the page cannot load. Checked by DEV-0130 VP-12.

**Where.** `web/src/components/planning/PlanningMainWindow.vue`, the `PageHeader` slot: the `v-if` on `SearchInput`, `PlanningToolbar` and `PlanningEpicsButton`.

## Code grounding

Layers: web only. The server, the API, the CLI and the MCP tools draw no Planning header.

- Modify: `web/src/components/planning/PlanningMainWindow.vue` (the `PageHeader` slot): `SearchInput`, `PlanningToolbar` and `PlanningEpicsButton` render in every state; `SearchInput` is disabled while `state` is `loading`, `empty` or `error`, `PlanningToolbar` takes `:disabled` while `state` is `empty` or `error`, and `PlanningEpicsButton` only while it is `error`, since with no sprints the Epics card still lists the epics and the button is how a narrow window opens it.
  - Reuse: `SearchInput`'s `:disabled="state === 'loading'"` in the same slot is the pattern.
  - Tier and composition: page container; no element added. Classes: none added. Layers: web only.
  - Shared defaults: none changed. Tests: `web/tests/PlanningMainWindow.test.js` (extend), bug.
- Modify: `web/src/components/planning/PlanningToolbar.vue`: a `disabled` prop passed to every `FilterPopover`, to `SortControl` and, on a phone, to `PlanningFilterMenu`. Clear (shown while a menu has a choice, which browser storage can keep while the page is empty) takes the same `disabled`, as the phone's Filter and sort menu already holds it.
  - Props: `disabled: { type: Boolean, default: false }`, declared as `SelectButton.vue` and `SearchInput.vue` declare it. `makeControlProps` is not used: its `label` is the visible text above a form control, which `SortControl`'s and `FilterPopover`'s `label` (the current choice, the menu's name) would clash with, and `docs/wiki/coding/vue/structure.md` (the `props/` section) makes it the factory of the form controls (`TextField.vue` and `TextArea.vue` spread it), which a menu trigger is not.
  - Events and docs: a JSDoc comment on the prop. Tier: molecule; no element added. Classes: none added.
- Modify: `web/src/components/board/SortControl.vue`, `web/src/components/board/FilterPopover.vue`, `web/src/components/planning/PlanningFilterMenu.vue`, `web/src/components/planning/PlanningEpicsButton.vue`: the same `disabled` prop, bound to the trigger `Button` as `:disabled="disabled"`.
  - Reuse: `Button.vue` takes the native `disabled` attribute and styles `.button:disabled` already, so no style is added. `DropMenu` opens only from the trigger's `toggle` and `keys`, which a disabled button does not fire.
  - Shared defaults: the Board page's `BoardToolbar.vue` uses `SortControl` and `FilterPopover` and passes no `disabled`, so it is unchanged by the `false` default.
  - Events and docs: a JSDoc comment on each new prop. Classes: none added. Icons: none. Storage: none.
- Test: `web/tests/PlanningMainWindow.test.js`: the regression tests below.

## Root cause

DEV-0085 added the search field and DEV-0130 the toolbar with the condition the error and empty states used for the page body, and DEV-0146 gave the Epics button the error half of it:

```vue
<SearchInput v-if="state !== 'error' && state !== 'empty'" ... :disabled="state === 'loading'" />
<PlanningToolbar v-if="state !== 'error' && state !== 'empty'" class="planning-main-window-toolbar" />
<PlanningEpicsButton v-if="state !== 'error'" :open="sheetOpen" @click="openSheet()" />
```

With no sprints (`usePlanning` returns `empty` when `hasSprints` is false) or a failed load (`error`), the controls are removed, and the header's layout changes. None of the triggers can show a disabled state today, since none takes a `disabled` prop.

## Fix

- `PlanningMainWindow.vue`: drop the three `v-if` conditions; `SearchInput` gets `:disabled="state !== 'ready'"`; `PlanningToolbar` gets `:disabled="state === 'empty' || state === 'error'"` and `PlanningEpicsButton` gets `:disabled="state === 'error'"`. The toolbar keeps working while the page loads, as today.
- `PlanningToolbar.vue`: `disabled` prop, passed on to each `FilterPopover`, `SortControl` and `PlanningFilterMenu`.
- `SortControl.vue`, `FilterPopover.vue`, `PlanningFilterMenu.vue`, `PlanningEpicsButton.vue`: `disabled` prop on the trigger `Button`.

## Verification

- [x] Failing test first: in `web/tests/PlanningMainWindow.test.js`, `keeps the header's controls, disabled, while there are no sprints` (`planning.state = 'empty'`: the search input, each filter menu's button, the sort button and the Epics button are in the header and each has the `disabled` attribute; Plan a sprint is enabled) and `keeps the header's controls, disabled, when the page cannot load` (`planning.state = 'error'`, the same assertions). Run `cd /storage/development/lioneil/diskette/web && npx vitest run tests/PlanningMainWindow.test.js` and record `Failure seen: <test>: <assertion line>` (the controls are missing today, so the first assertion that finds one fails). Corrected after the Epics button fix: the empty-state test expects the Epics button enabled.
  - Failure seen (review fixes): disables Clear, kept from a stored filter, in the empty state and in the error state: `expect(clear.disabled).toBe(true)` (`expected false to be true`), in `web/tests/PlanningMainWindow.test.js`. Now passes.
  - Failure seen (review fixes): SearchInput disables the clear button while the field is disabled: `expect(el.querySelector('.search-input-clear').disabled).toBe(true)` (`expected false to be true`), in `web/tests/SearchInput.test.js`. Now passes.
  - Enabled-state tests, shown able to fail: with `:disabled="true"` hard-wired on `PlanningToolbar`, `enables the header controls on a ready page`, `enables the phone Filter and sort button on a ready page` and `enables the filter menus and the sort while the page loads, with the search field disabled` fail; with it hard-wired on `SearchInput`, `enables the header controls on a ready page` fails. Restored after each run.
  - Failure seen (Epics button fix): keeps the header controls, disabled, while there are no sprints: `expect(root.querySelector('[data-epics-button]').disabled).toBe(state === 'error')` (`expected true to be false`). Now 30 passed.
  - Failure seen: keeps the header controls, disabled, while there are no sprints: `expect(field).not.toBeNull()` (`expected null not to be null`), and the same test for the error state; the phone cases failed at `expect(button).toBeTruthy()`. Now 30 passed.
- [x] Repro: the ticket's steps to reproduce, run again in headless Chrome at 1440 px and 390 px, light and dark: the header holds the search field, the filter menus (the Filter and sort button at 390 px), the sort button and the Epics button, disabled, laid out as on a page with sprints; Tab goes from the sidebar to Plan a sprint without stopping on them; hover shows no hover fill.
  - Re-run after the review fixes in headless Chrome over CDP (empty project, then with a sprint; `Network.setBlockedURLs` for the error state), 1440 and 390 px, light and dark: empty, error and with-a-sprint states as before; Tab at 1440 px passes the disabled controls and reaches Plan a sprint.
  - headless Chrome over CDP, 1440 and 390 px, light and dark: the header controls (search, six filter menus and sort at 1440, Filter and sort and Epics at 390) are `disabled` in the empty and the forced error state (sprints request blocked), at the same coordinates as on a page with a sprint; computed opacity 0.45, background transparent on hover; Tab from the page top passes the sidebar and reaches Plan a sprint with no stop on a disabled control. Re-run after the Epics button fix at 1440 and 390 px with no sprints: the Epics button is enabled and opens the Epics sheet at 390 px; the other header controls stay disabled; with a sprint every control is enabled.
- [x] Happy path still works: on a project with a sprint, the filters and the sort change the rows, and the Board page's search, filters and sort work as before.
  - with a sprint planned, every control is enabled and in the same place; the Board page's components default `disabled` to false and its markup is untouched.
- [x] Regression test passes: `cd /storage/development/lioneil/diskette/web && npx vitest run && npm run lint && npm run lint:rules && npm run build`.
  - after the review fixes: `npx vitest run`, `npm run lint`, `npm run lint:rules` and `npm run build` exit 0.
  - vitest 144 files, 1336 tests passed; `npm run lint` and `lint:rules` (247 pass, 0 fail) and `npm run build` exit 0 (re-run after the Epics button fix).

## User Testing Guide

*Rehearsed 2026-11-17: driven once, 0 steps corrected and re-driven; steps 1 to 5 re-driven after the review fixes.*
*Needs you: nothing.*

### Setup

1. Build the branch: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project with an epic and no sprint: `rm -rf /tmp/no-sprints && mkdir /tmp/no-sprints && cd /tmp/no-sprints && git init -q && D=/storage/development/lioneil/diskette/diskette && $D init --key ABC --name Empty && $D new "One" && $D new "Checkout" --type epic`.
3. Run `$D serve --port 7798` in the foreground (Ctrl+C stops it).

### Walkthrough *(covers DEV-0130 VP-12)*

1. Open http://127.0.0.1:7798/planning at 1440 px: the page reads "No sprints yet." and the header shows the search field, the filter menus and the sort button, each greyed out; Plan a sprint is enabled.
2. Press Tab from the page's top: focus skips the disabled controls and reaches Plan a sprint.
3. Narrow the window to 390 px: the Filter and sort button shows, disabled; the Epics button is enabled and opens the Epics sheet.
4. Still at 390 px, open Chrome DevTools, Network, right-click any request and choose Block request URL, enter `*/api/v1/sprints*`, and reload: the page reads "Cannot load the sprints." and the Filter and sort button and the Epics button are both disabled. Remove the block in DevTools' Network request blocking panel and reload.
5. Widen the window to 1440 px, plan a sprint with Plan a sprint, then reload: the controls are enabled and filter and sort the rows.

### Cleanup

1. Stop the server with Ctrl+C and run `rm -rf /tmp/no-sprints`.
