# Clean up composables with onScopeDispose and detached watcher scopes

Ticket: DEV-0100, part of the epic DEV-0094 (row 6 of the analysis's ticket table). The guide page is `docs/wiki/coding/vue/composables.md`: "Watchers on shared state run once, in a detached scope" (line 172) and "Clean up with `onScopeDispose`" (line 286). The audit lines are `docs/dev/backlog/DEV-0094/DEV-0094-analysis-migrate-the-web-frontend-to-the-coding-style-guide.md` lines 160 to 166 and 772. The work is on `feature/DEV-0100-composable-scope-cleanup` in the main checkout, cut from `6858e7b`.

## Summary

Every composable in `web/src/composables/` that adds a listener, timer, observer or library instance removes it in `onScopeDispose`, so the cleanup ends with the component or scope that called the composable. The 18 composables that use `onBeforeUnmount` switch to `onScopeDispose`, three timer composables that never cleaned up gain it, and the shared watchers of 5 modules move from import time into a module-scope `effectScope(true)` that the first call creates, the pattern `useSidebar.js:25` already uses. The board looks and behaves as before.

Two composables keep their app-lifetime listeners on purpose (`useLiveUpdates`, `useToast`), and `useDebounce` guards its call with `getCurrentScope()` because `useLiveUpdates.js:58` and `:59` call it at module scope. The decisions are below.

## Re-audit

Counted from the code at `6858e7b`, not from the analysis. Files were renamed since the analysis (`useNewTicket.js` is `useNewTicketModal.js`, `useAddDocument.js` is `useAddDocumentModal.js`) and the line numbers moved.

### Bucket A: `onBeforeUnmount` in composables (18 files, 19 calls; the ticket says 17)

- `useSprintChip.js:230`, `useTicketFields.js:274` and `:493`, `useBodyEditor.js:398`, `useBoardScroll.js:92`, `useMarkdown.js:242`, `useEscapeClose.js:17`, `useSearchShortcut.js:21`
- `useCopyFeedback.js:23`, `useCaretTo.js:28`, `useDropMenu.js:351`, `useLaneSortable.js:72`, `usePlanningSortable.js:134`, `usePlanningRowMenu.js:125`, `useOutline.js:93`, `useRetryButton.js:29`
- `useEditGuard.js:28`, `useTicketPanel.js:87`, `useShortcuts.js:107`

No `.vue` file and nothing outside `composables/` uses `onBeforeUnmount` or `onUnmounted` (grep over `web/src`). Components are out of scope for this reason and because the ticket names composables.

### Bucket B: listeners with no `onScopeDispose` (12 files; the ticket says 12)

Files with `addEventListener` and no `onScopeDispose`: `useLiveUpdates.js:109,110,113`, `useSearchShortcut.js:20`, `useBoardScroll.js:90`, `usePlanningMotion.js:30`, `useOutline.js:87`, `useEscapeClose.js:16`, `useTicketFields.js:273,345 to 348`, `useSprintChip.js:177 to 179`, `useDropMenu.js:232 to 235`, `useTicketPanel.js:84`, `useShortcuts.js:106`, `useEditGuard.js:27`.

Eleven of the twelve are also in bucket A, so the two buckets overlap and the real count of files to edit is smaller than 17 + 12. Only two files in bucket B have no cleanup at all: `useLiveUpdates.js` and `usePlanningMotion.js`. Neither changes (decisions 2 and 3).

Timers with no cleanup outside both buckets: `useKeySequence.js:18`, `useDebounce.js:12`, `useLivePulse.js:18`. They change (decision 4). Other timers and observers already have a cleanup in bucket A: `useCopyFeedback.js:20`, `useRetryButton.js:23`, `useDropMenu.js:276,278`, `useTicketFields.js:260`, `useCaretTo.js:25`, `useOutline.js:85`. `useToast.js:21,30` and `useBoardLoad.js:19` are left (decision 2 and 5).

### Bucket C: shared watchers at module scope (5 modules, 10 watchers; the ticket says 5)

- `useBoardView.js:125`, `:168` (with `immediate: true`), `:181`
- `usePlanningCollapse.js:49` (with `immediate: true`), `:65`, `:67`
- `useNewTicketModal.js:20`, `:26`
- `useAddDocumentModal.js:17`
- `useDoneWindow.js:36`

`useSidebar.js:25` already uses `effectScope(true)`. Module-scope `computed` calls (`useBoardView.js:96,131`, `useDoneWindow.js:45`, `useConfirmDialog.js:16,17`, `useBoard.js:27`, `useMeta.js:8`, `useOverlay.js:6`, `usePlanningFilter.js:7,8`, `useSprints.js:13`) are not watchers, hold no subscription and need no scope.

### Already correct (5 files)

`useMediaQuery.js:16` (guarded with `getCurrentScope()`), `useDrawerShortcuts.js:96`, `usePlanningFilterAnnouncement.js:35`, `useFocusTrap.js:43` and `useDrawerStack.js:223`.

### Existing suppressions

`web/eslint-suppressions.json` has no entry for any file under `web/src/composables/`, and no ESLint rule reports `onBeforeUnmount` (the guide marks both rules "Enforced by: review"). The ticket's pruning clause therefore has nothing to prune: `npx eslint --prune-suppressions` is run and must leave the file unchanged.

## Facts

- In Vue 3.5.44 `unmountComponent` runs the `beforeUnmount` hooks, then `scope.stop()`, then unmounts the subtree (`runtime-core.cjs.js:6923` to `:6935`). A cleanup moved to `onScopeDispose` therefore still sees every template ref and DOM node, and runs after the same `beforeUnmount` hooks as before. `scope.stop()` stops the component's watchers before it runs the cleanups, so a cleanup cannot depend on a watcher of the same scope firing.
- Every caller of the 18 composables is a component `setup`, or a composable called from one: `App.vue:14` calls `useBootstrap`, which calls `useShortcuts`; `useBodyEditor` and `useTitleEdit` call `useEditGuard`; `useShortcuts` calls `useKeySequence`; the rest are called in a component's script (`SprintChip.vue:20`, `TicketMeta.vue:70`, `BodyEditor.vue:102`, `KanbanBoard.vue:22`, `Markdown.vue:16`, `Modal.vue:31`, `SearchInput.vue:24`, `CopyButton.vue:14`, `Banner.vue:18`, `DropMenu.vue:55`, `KanbanColumn.vue:39`, `PlanningRows.vue:29`, `PlanningRowMenu.vue:12`, `PlanningRow.vue:33`, `OutlineRail.vue:15`, `OfflineBanner.vue:10`, `PlanningMainWindow.vue:34`, `ItemDetail.vue:62`, `LiveStatus.vue:8`). None is called at module scope, from a plain function or from an event handler, with two exceptions.
- `useDebounce` is called at module scope by `useLiveUpdates.js:58` and `:59`, where no scope is active. `onScopeDispose` there would warn at import time and never fire.
- `usePlanningRowMenu` returns `register`, whose `onBeforeUnmount` (line 125) runs inside the function. Its only caller is `usePlanningRowMenu.js:142`, inside the composable, so it runs during `setup`.
- The `onMounted` listeners (`useEscapeClose`, `useSearchShortcut`, `useShortcuts`, `useTicketPanel`, `useBoardScroll`, `useCaretTo`, `useLaneSortable`, `usePlanningSortable`) already need a component instance, so their tests mount a component with `createApp`.
- Three existing tests run a changed composable under `effectScope` and `scope.stop()` (`useTicketFieldsOpen.test.js`, `useOutline.test.js`, `useFocusTrap.test.js`). With `onBeforeUnmount` their cleanup never ran there; with `onScopeDispose` it does.
- Tests mount with `createApp` and `h` under `// @vitest-environment happy-dom`, and `@vue/test-utils` is not installed (`web/tests/useDropMenu.test.js`, `useShortcutsGo.test.js`, `usePlanningSortable.test.js`).
- Moving a watcher from import time to the first call changes nothing observable: the state a watcher reads is private to its module and changes only through the composable, so nothing can change before the first call. The two `immediate: true` watchers run on the first call and read the state as it is then.
- `useBoardView.js:129` calls `useDoneWindow()` at module scope, so the done window's scope is created when `useBoardView` is imported. The scope is detached, so no active scope is needed.

## Decisions

1. **`onScopeDispose` is called directly, not behind `getCurrentScope()`,** in every composable a component calls. A call with no scope is a misuse and the dev warning is the signal. The exception is `useDebounce` (decision 4).
2. **`useLiveUpdates` and `useToast` are not changed.** Both are module singletons: `start()` opens one event stream and three window listeners for the life of the page, and the toast timers belong to toasts that outlive any component. No scope owns them, so an `onScopeDispose` would end them with whichever component called first. Adding a `stop()` with no caller is code nobody asked for. The note stays in the composable's JSDoc. Open question 1.
3. **`usePlanningMotion.js:30` is not changed.** Its `{ once: true }` listener sits on a row element that the page removes, and it is not registered against a composable's scope.
4. **Timers gain cleanup.** `useKeySequence` and `useLivePulse` clear their timer in `onScopeDispose`. `useDebounce` does it behind `if (getCurrentScope())`, the idiom `useMediaQuery.js:16` uses, because its module-scope callers have no scope and the guard keeps both uses correct.
5. **`useBoardLoad.js:19` is not changed.** It queues a one-shot lazy import and holds nothing to remove.
6. **Each detached scope is per module,** as `useSidebar.js` writes it: a module `let scope`, a `wire` function holding the watchers, and `if (!scope) { scope = effectScope(true); scope.run(wire); }` at the top of the exported function. No shared helper, because the five modules share no code beyond those three lines and the guide shows the inline form.
7. **Components stay out.** No component uses a lifecycle cleanup hook (Bucket A), and the guide's rule is about composables.
8. **The suppression pruning is a no-op** (see Existing suppressions). It is run and recorded, not skipped.
9. **No mockup and no Feature checklist:** no UI changes, and the ticket's type is `task`.
10. **Test files are named for the composable or the group they prove.** Source comments, test names and commit subjects describe the code and never name a ticket, a phase or a task.

## Acceptance Criteria

1. `grep -rn "onBeforeUnmount\|onUnmounted" web/src` prints nothing.
2. Each of the 18 Bucket A files and `useKeySequence.js`, `useDebounce.js` and `useLivePulse.js` removes what it added in `onScopeDispose`, and `useDebounce` guards the call with `getCurrentScope()`.
3. After the scope of a component that used `useEscapeClose`, `useSearchShortcut`, `useShortcuts`, `useEditGuard`, `useDropMenu`, `useTicketFields`, `useOutline`, `useBoardScroll`, `useCaretTo`, `useCopyFeedback`, `useRetryButton`, `useKeySequence` or `useLivePulse` stops, a dispatched key, mouse, resize, scroll, wheel or `beforeunload` event reaches none of their handlers and no timer fires, as the tests prove.
4. `useBoardView`, `usePlanningCollapse`, `useNewTicketModal`, `useAddDocumentModal` and `useDoneWindow` create their watchers inside `effectScope(true)` on the first call: no watcher exists before the first call, two consumers share one watcher, and the watcher keeps running after the first caller unmounts.
5. `useSidebar.js` is unchanged, and `grep -c "effectScope(true)"` over the six files (`useSidebar` and the five modules) prints 1 for each.
6. `npx eslint --prune-suppressions` leaves `web/eslint-suppressions.json` unchanged, `npm run lint` exits 0 and `npx vitest run` passes.
7. A headless browser pass over the board (VP-5) shows no change in behavior and no console warning that names an effect scope or a lifecycle hook.
8. `docs/wiki/coding/` is unchanged.

## Out of Scope

- `useLiveUpdates`, `useToast`, `usePlanningMotion` and `useBoardLoad` (decisions 2, 3 and 5), pending open question 1.
- Components, directives and `api/`: none uses a lifecycle cleanup hook, and `api/events.js` returns the stream for its caller to close.
- A new ESLint rule for `onBeforeUnmount`, and a `stop()` for the live stream.
- Renames of the composables that name an action (a separate row of the analysis).
- A mockup, a Feature checklist and wiki pages.

## Verification Plan

### VP-1: Cleanup is in `onScopeDispose` everywhere (covers AC 1, 2, 5)

- **Preconditions:** the branch, with `web/node_modules` installed.
- **Expectations:** no lifecycle cleanup hook is left in `web/src`, every composable of Buckets A and the three timer files names `onScopeDispose`, and the six scope files name `effectScope(true)` once.
- **Verified when:** `grep -rn "onBeforeUnmount\|onUnmounted" web/src` prints nothing, `grep -L onScopeDispose` over the 21 files prints nothing, `grep -c "effectScope(true)"` over `useSidebar.js` and the five Bucket C files prints `1` for each, and `git diff 6858e7b --stat -- web/src/composables/useSidebar.js` prints nothing.

### VP-2: A stopped scope leaves no listener or timer (covers AC 3)

- **Preconditions:** VP-1 holds.
- **Expectations:** each cleanup test mounts or runs the composable, ends the scope, then dispatches the event or advances the timers, and sees no effect and a `removeEventListener` call with the same handler it added.
- **Verified when:** `npx vitest run tests/useKeyListeners.test.js tests/useTimerCleanup.test.js tests/useDomCleanup.test.js` and the added cases in `useDropMenu.test.js`, `useTicketFieldsOpen.test.js`, `useOutline.test.js`, `useShortcutsGo.test.js`, `usePlanningRowMenu.test.js` and `usePlanningSortable.test.js` pass.

### VP-3: The shared watchers are detached and run once (covers AC 4)

- **Preconditions:** VP-1 holds.
- **Expectations:** with a fresh copy of each module, changing its state before any call runs no watcher, after the first call the watcher runs once per change with two consumers mounted, and it still runs after the first consumer unmounts.
- **Verified when:** `npx vitest run tests/useSharedWatchers.test.js` passes, and the existing `useBoardView*.test.js`, `usePlanningCollapse.test.js` and `useDoneWindow.test.js` pass unchanged.

### VP-4: Lint, suppressions and the suite (covers AC 6, 8)

- **Preconditions:** VP-2 and VP-3 hold.
- **Expectations:** every check passes and the suppressions file is unchanged.
- **Verified when:** `npx eslint --prune-suppressions` then `git diff --stat -- web/eslint-suppressions.json` prints nothing, `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` in `web/` exit 0, and `git diff 6858e7b --stat -- docs/wiki/coding` prints nothing.

### VP-5: The board looks and behaves as before (covers AC 7)

- **Preconditions:** `npm run build` in `web/`, then `go build -o /tmp/diskette ./cmd/diskette` from the repository root, then `/tmp/diskette serve` in the foreground (`127.0.0.1:7700`), driven in a headless browser with the console captured.
- **Expectations:** at 1440 px the ticket drawer opens and closes with Escape and a second Escape does nothing further; a drop menu opens, closes on Escape, outside click and window resize, and leaves no stale handler after it closes; the board shortcuts (`N` for a new ticket, `G` then `P` for Planning, `/` for the search field) work and stop working only while a dialog is open; the Planning page collapses a group, reloads with it still collapsed, and the Closed sprints toggle keeps its state across a reload; the filter, sort and collapsed lanes of the board survive a reload; and the Done window setting survives a reload. At 390 px the sidebar sheet opens from the toggle and closes on a lane pick, and the board scroll glides with the wheel at 1440 px. Navigating from the board to Planning and back leaves no duplicated reaction to a key (one `N` opens one modal).
- **Verified when:** the run lists each observation above as seen, and the console shows 0 errors and 0 warnings matching `effect scope`, `onScopeDispose` or `no active component instance`.
