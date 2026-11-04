# Clean up composables with onScopeDispose and detached watcher scopes

Ticket: DEV-0100. Spec: `DEV-0100-spec-clean-up-composables-with-onscopedispose-and-detached.md` beside this file. Branch: `feature/DEV-0100-composable-scope-cleanup`, cut from `6858e7b`, worked in the main checkout `/storage/development/lioneil/diskette` (no worktree). Type: feature (a task with no UI).

## Open points the guide leaves

1. **`useLiveUpdates` and `useToast` keep their app-lifetime listeners and timers.** Answer: unchanged, noted in their JSDoc (spec decision 2). Alternative: wrap `start()` in a detached scope with an `onScopeDispose` that closes the stream and removes the three window listeners, plus an exported `stop()` for tests. It adds an API with no caller. Needs the user's word only if they want it.
2. **`useDebounce` guards with `getCurrentScope()`.** Answer: yes, because `useLiveUpdates.js:58,59` call it at module scope. Alternative: move those two calls into `start()`, which changes `useLiveUpdates`.
3. **The ticket counts 17, 12 and 5; the code has 18 files (19 calls), 12 files (11 of them in the first set) and 5 modules (10 watchers).** The spec's Re-audit lists each. The ticket text is not edited here.
4. **Three timer composables outside the ticket's counts gain cleanup** (`useKeySequence`, `useDebounce`, `useLivePulse`), because the guide's rule names timers and they are the same shape as the rest.
5. **`useTicketPanel`, `useSprintChip`, `useBodyEditor` and `useMarkdown` get no new unit test.** Their dependencies (the API layer, the router, a TipTap editor, the Markdown renderer) cost more to stub than the one-line change proves. They are covered by VP-5 and by a read of the diff. Alternative: stub the four modules each imports, which is about 40 lines per test.

## Code grounding

- Modify (Bucket A, 18 files in `web/src/composables/`): `useSprintChip.js`, `useTicketFields.js`, `useBodyEditor.js`, `useBoardScroll.js`, `useMarkdown.js`, `useEscapeClose.js`, `useSearchShortcut.js`, `useCopyFeedback.js`, `useCaretTo.js`, `useDropMenu.js`, `useLaneSortable.js`, `usePlanningSortable.js`, `usePlanningRowMenu.js`, `useOutline.js`, `useRetryButton.js`, `useEditGuard.js`, `useTicketPanel.js`, `useShortcuts.js`. Each swaps the `onBeforeUnmount` import and call for `onScopeDispose`.
- Modify (timers, 3 files): `useKeySequence.js`, `useDebounce.js`, `useLivePulse.js`.
- Modify (Bucket C, 5 files): `useBoardView.js`, `usePlanningCollapse.js`, `useNewTicketModal.js`, `useAddDocumentModal.js`, `useDoneWindow.js`.
- Mirror: `web/src/composables/useSidebar.js:1` and `:25` (the `let scope`, the `wire` function and `effectScope(true)`), `web/src/composables/useMediaQuery.js:16` (the `getCurrentScope()` guard).
- Create (tests): `web/tests/useKeyListeners.test.js`, `web/tests/useTimerCleanup.test.js`, `web/tests/useDomCleanup.test.js`, `web/tests/useSharedWatchers.test.js`. Extend: `useDropMenu.test.js`, `useTicketFieldsOpen.test.js`, `useOutline.test.js`, `useShortcutsGo.test.js`, `usePlanningRowMenu.test.js`, `usePlanningSortable.test.js`.
- Mirror for tests: `web/tests/useDropMenu.test.js:6` to `:20` (mount a composable in `createApp` and keep the result), `web/tests/useTicketFieldsOpen.test.js:14` to `:32` and `web/tests/useOutline.test.js:17` to `:27` (`effectScope`, `scope.run`, `scope.stop`), `web/tests/useDoneWindow.test.js:9` to `:16` (`vi.resetModules()` and dynamic `import` for a fresh module).
- Read only: `docs/wiki/coding/vue/composables.md` (lines 172 to 230 and 286 to 340), `docs/wiki/coding/vue/jsdoc.md`; Vue's unmount order at `web/node_modules/@vue/runtime-core/dist/runtime-core.cjs.js:6915` to `:6935`.
- Timing facts that decide the order of work: `scope.stop()` runs after the `beforeUnmount` hooks and before the subtree is unmounted, so the cleanups below still see their template refs and DOM. They run after the component's own watchers stop, so none may rely on a watcher of the same scope. The cleanups whose order matters: `useBoardScroll` (reads `board.value`), `useOutline` (reads `scroller()`), `useBodyEditor` (`destroy` reads the editor's host element) and `useTicketFields` (`flushStep` sends the last pending step, which reads plain props, not a watcher's output). Each keeps its cleanup body unchanged, so the order inside each cleanup is as before.
- Baselines (recorded in Task 1 Step 1): `npx vitest run` file and test counts, `npm run lint` exit code, and `git diff --stat -- eslint-suppressions.json`.

## Global Constraints

- Run everything from `/storage/development/lioneil/diskette/web` unless a step says otherwise. `docs/wiki/coding/` is an installed copy of `codrasil/coding`: read it, never edit it.
- Test first: write the test, run it and watch it fail because the cleanup is missing, then change the composable and watch it pass. A cleanup test fails on the old code for the stated reason: the listener is still attached after the scope stops.
- Tests mount with `createApp` and `h` under `// @vitest-environment happy-dom`, unmount in `afterEach`, and use `effectScope` with `scope.run` and `scope.stop()` where the composable has no `onMounted`. `@vue/test-utils` is not installed and is not added.
- Change a composable only as its task says: swap the hook, keep the cleanup body, keep every other line. Complete the JSDoc of any function the change touches (description, `@param`, `@returns`, as the rest of the repo's composables have). Add no ticket, plan or task wording to a comment.
- Source comments, test names and commit messages describe the code and never name a ticket code, a phase, a task, a plan or a spec. Test names read as behavior, such as `removes the key listener when the scope stops`.
- No `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` or `any`. No em or en dash anywhere.
- After each task: `npx eslint <the task's files>` exits 0, `npx prettier --check <the task's files>` exits 0 and `npm run lint:types` still reports 0 errors. Never run `npm run format` or `eslint --fix` on the tree: format touched files with `npx prettier --write <files>`.
- `web/eslint.config.js`, `web/cspell.json` and `web/eslint-suppressions.json` are not edited by hand.
- Commits are Conventional Commits subject lines only, with no body unless it carries a reason the diff cannot show, and no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Attribution is off and binds every subagent that runs a step.
- No worktrees: the work stays in the main checkout on the current branch. No new files outside the ones the tasks list.

## Phase 1: Key listeners and popover listeners

### Task 1: Baselines, the key listeners and the route guard

**Files:** modify `web/src/composables/useEscapeClose.js`, `useSearchShortcut.js`, `useShortcuts.js`, `useTicketPanel.js`, `useEditGuard.js`; create `web/tests/useKeyListeners.test.js`; extend `web/tests/useShortcutsGo.test.js`.

- [x] **Step 1:** Record the baselines in the progress note: `npx vitest run 2>&1 | grep -E 'Test Files|Tests '`, `npm run lint; echo $?`, `git diff --stat -- eslint-suppressions.json` (empty).
- [x] **Step 2:** Write `tests/useKeyListeners.test.js`, which mounts a one-component app per composable and keeps the app to unmount, with `afterEach` unmounting. Expect every test to fail first:
  - `useEscapeClose calls close on Escape while mounted`: dispatch `keydown` Escape on `document`, `close` called once.
  - `useEscapeClose stops listening once the component unmounts`: `app.unmount()`, dispatch Escape, `close` still called once.
  - `useEscapeClose removes the capture listener it added`: spy `document.removeEventListener`; after unmount it was called with `'keydown'`, the same function `addEventListener` received, and `true`.
  - `useSearchShortcut focuses the field on "/" while mounted` and `useSearchShortcut ignores "/" after unmount`: the `input` ref's `focus` spy is called once, then not again.
  - `useEditGuard removes its beforeunload listener when the scope stops`: mock `vue-router` (`vi.mock('vue-router', () => ({ onBeforeRouteLeave: vi.fn(), onBeforeRouteUpdate: vi.fn() }))`), run in `effectScope`, `scope.stop()`, spy `window.removeEventListener` called with `'beforeunload'` and the function `addEventListener` received.
- [x] **Step 2b:** In `tests/useShortcutsGo.test.js` add `stops reacting to keys after the component unmounts`: mount as that file does, press the file's existing "go" sequence once to see it act, `app.unmount()`, press it again and assert the router (or the spy the file already uses) saw no second navigation.
- [x] **Step 3:** In each of the five files replace the `onBeforeUnmount` import with `onScopeDispose` (`useShortcuts.js:107`, `useEscapeClose.js:17`, `useSearchShortcut.js:21`, `useTicketPanel.js:87`, `useEditGuard.js:28`) and the call with `onScopeDispose(...)`, same body. The `onMounted` that adds each listener stays.
- [x] **Step 4:** `npx vitest run tests/useKeyListeners.test.js tests/useShortcutsGo.test.js` passes. `useTicketPanel` has no test (open point 5): its diff is the one-word swap and VP-5 covers Escape in the drawer.
- [x] **Step 5:** Commit: `refactor(web): remove key listeners with onScopeDispose`.

### Task 2: The popover trio

**Files:** modify `web/src/composables/useDropMenu.js`, `useSprintChip.js`, `useTicketFields.js`; extend `web/tests/useDropMenu.test.js`, `web/tests/useTicketFieldsOpen.test.js`.

- [x] **Step 1:** In `useDropMenu.test.js` add, using its `setup()` (a mounted app) and expecting both to fail first:
  - `removes its window and document listeners when the component unmounts`: `menu.show(anchorElement)`, spy on `document.removeEventListener` and `window.removeEventListener`, `app.unmount()`: `mousedown` on `document`, and `keydown`, `resize`, `scroll` on `window` were each removed with the function that was added.
  - `ignores a resize after it unmounts`: open, unmount, dispatch `resize` on `window`, and the `emit` spy was not called by `dismiss`.
- [x] **Step 2:** In `useTicketFieldsOpen.test.js` add `removes the popover listeners and sends the pending step when the scope stops`: with its existing `scope.run(() => useTicketFields(...))` harness open a popover (the file's existing way), `scope.stop()`, spy `document.removeEventListener('keydown', …, true)`, `document.removeEventListener('mousedown', …)`, `window.removeEventListener('resize', …)` and `('scroll', …, true)` and `('pagehide', …)`, each called once, and the `writes` stub receives the pending step once.
- [x] **Step 3:** Swap the hook: `useDropMenu.js:351` (body `clearHover(); unlisten();` stays), `useTicketFields.js:274` (body removes `pagehide` and calls `flushStep()`) and `:493` (`onScopeDispose(unlisten)`), `useSprintChip.js:230` (`onScopeDispose(unlisten)`). Update each file's import line.
- [x] **Step 4:** `npx vitest run tests/useDropMenu.test.js tests/useTicketFieldsOpen.test.js tests/useTicketFieldsStep.test.js` passes. `useSprintChip` has no test (open point 5); VP-5 opens the sprint chip's popover and closes it on Escape and resize.
- [x] **Step 5:** Commit: `refactor(web): remove popover listeners with onScopeDispose`.

### Testing

- [x] **Unit** · `npx vitest run tests/useKeyListeners.test.js tests/useShortcutsGo.test.js tests/useDropMenu.test.js tests/useTicketFieldsOpen.test.js tests/useTicketFieldsStep.test.js`: every file passes.
- [x] **Feature** · `grep -n "onBeforeUnmount" src/composables/{useEscapeClose,useSearchShortcut,useShortcuts,useTicketPanel,useEditGuard,useDropMenu,useSprintChip,useTicketFields}.js` prints nothing, and `npm run lint:js` and `npm run lint:types` exit 0.
- [x] **Verification** · Spec VP-1 (these eight files) and the first part of VP-2.

##### Manual *(covers VP-1, VP-2)*

1. `npx vitest run tests/useKeyListeners.test.js tests/useDropMenu.test.js`. Expect 2 files passing.
2. Check the diff: `git diff 6858e7b -- src/composables/useDropMenu.js | grep -E '^[-+][^-+]'`. Expect only the import line and the `onBeforeUnmount` to `onScopeDispose` line to differ.
3. `npx vitest run 2>&1 | grep -iE "no active (component|effect)"`. Expect no output.

## Phase 2: Observers, libraries, timers and the row menu

### Task 3: Observers, frames and library instances

**Files:** modify `web/src/composables/useBoardScroll.js`, `useOutline.js`, `useCaretTo.js`, `useMarkdown.js`, `useBodyEditor.js`, `useLaneSortable.js`, `usePlanningSortable.js`; create `web/tests/useDomCleanup.test.js`; extend `web/tests/useOutline.test.js`, `web/tests/usePlanningSortable.test.js`.

- [x] **Step 1:** Write `tests/useDomCleanup.test.js` (mounted apps, failing first):
  - `useBoardScroll stops gliding on the wheel after the component unmounts`: mount a component that renders a `div` bound to a `ref` and calls `useBoardScroll(board)`, dispatch a `WheelEvent` on it, `app.unmount()`, spy `board.removeEventListener` called with `'wheel'` and the function added (`{ passive: false }` is on the add only).
  - `useBoardScroll cancels a pending frame on unmount`: stub `requestAnimationFrame` to hold the callback and spy `cancelAnimationFrame`, wheel once, unmount, spy called with the frame id.
  - `useCaretTo disconnects its ResizeObserver on unmount`: stub `globalThis.ResizeObserver` with a class recording `observe` and `disconnect`, mount with a `targetId`, unmount, `disconnect` called once.
  - `useCaretTo observes nothing without a target id`: unmount with no `targetId`, `disconnect` never called.
- [x] **Step 2:** In `useOutline.test.js` add `disconnects the observer and removes the scroll listener when the scope stops`: with its `effectScope` harness, stub `MutationObserver` to record `disconnect`, spy on the scroller's `removeEventListener('scroll', …)`, `scope.stop()`, both called once and a later `scroll` event changes `outline.active` no further.
- [x] **Step 3:** In `usePlanningSortable.test.js` add `destroys its Sortable when the component unmounts` (the file's mocked `Sortable.create` returns an object with a `destroy` spy; skip the test if the file already asserts exactly this and say so in the progress note).
- [x] **Step 4:** Swap the hook: `useBoardScroll.js:92`, `useOutline.js:93`, `useCaretTo.js:28`, `useMarkdown.js:242` (`turn++` stays), `useBodyEditor.js:398` (`destroy`), `useLaneSortable.js:72`, `usePlanningSortable.js:134` (`destroy`), with their import lines. The cleanup bodies are unchanged: they read template refs and the editor host, which the unmount order keeps in place until after the scope stops.
- [x] **Step 5:** `npx vitest run tests/useDomCleanup.test.js tests/useOutline.test.js tests/usePlanningSortable.test.js tests/KanbanColumn.test.js` passes (`KanbanColumn.test.js` mounts `useLaneSortable`). `useMarkdown` and `useBodyEditor` get no new test (open point 5).
- [x] **Step 6:** Commit: `refactor(web): release observers and library instances with onScopeDispose`.

### Task 4: Timers

**Files:** modify `web/src/composables/useCopyFeedback.js`, `useRetryButton.js`, `useKeySequence.js`, `useDebounce.js`, `useLivePulse.js`; create `web/tests/useTimerCleanup.test.js`; extend `web/tests/useKeySequence.test.js` only if its existing cases need the scope (they call `useKeySequence()` outside a scope: wrap that call in `effectScope().run` if Vue warns, and stop the scope in `afterEach`).

- [x] **Step 1:** Write `tests/useTimerCleanup.test.js` with `vi.useFakeTimers()`, expecting failures first:
  - `useCopyFeedback does not reset isCopied after the scope stops`: run in `effectScope`, `await onClick()` with `copy` resolving true, `scope.stop()`, spy `clearTimeout` called with the pending timer, advance 1200 ms and `vi.getTimerCount()` is 0.
  - `useRetryButton clears its working timer when the scope stops`: `retry()`, `scope.stop()`, `vi.getTimerCount()` is 0.
  - `useKeySequence clears its window when the scope stops`: `start()`, `scope.stop()`, `vi.getTimerCount()` is 0.
  - `useLivePulse clears its ring timer when the scope stops`: mock `useLiveUpdates` (`vi.mock('@/composables/useLiveUpdates.js', …)` returning a `pulse` ref), bump `pulse`, `await nextTick()`, `scope.stop()`, `vi.getTimerCount()` is 0.
  - `useDebounce runs the function after the delay inside a scope`: unchanged behavior, one call after `ms`.
  - `useDebounce clears a pending call when its scope stops`: inside a scope, call, `scope.stop()`, advance `ms`, `fn` not called.
  - `useDebounce works with no active scope and does not warn`: call `useDebounce(fn, 10)` outside any scope with `console.warn` spied, call and advance, `fn` called once and `console.warn` not called with an `onScopeDispose` message.
- [x] **Step 2:** `useCopyFeedback.js:23` and `useRetryButton.js:29` swap `onBeforeUnmount` for `onScopeDispose`. `useKeySequence.js` and `useLivePulse.js` gain `onScopeDispose(clear)` and `onScopeDispose(() => clearTimeout(timer))` after their `timer` declaration (the composables have no cleanup today). `useDebounce.js` gains the guard, the one place code is the decision:

```js
import { getCurrentScope, onScopeDispose } from 'vue';

export const useDebounce = (fn, ms) => {
  let timer;
  // Called at module scope by a shared module, where no scope is active and there is nothing to end the timer with.
  if (getCurrentScope()) onScopeDispose(() => clearTimeout(timer));
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
```

  The JSDoc above `useDebounce` gains one sentence naming the guard.
- [x] **Step 3:** `npx vitest run tests/useTimerCleanup.test.js tests/useKeySequence.test.js tests/useTicketSearch.test.js tests/useLiveUpdates.test.js` passes. `useLiveUpdates.test.js` imports `useDebounce` at module scope through `useLiveUpdates.js`: it must stay silent.
- [x] **Step 4:** Commit: `refactor(web): clear composable timers with onScopeDispose`.

### Task 5: The planning row menu's registration

**Files:** modify `web/src/composables/usePlanningRowMenu.js`; extend `web/tests/usePlanningRowMenu.test.js`.

- [x] **Step 1:** Add `clears the registered menu when the scope stops`: in `effectScope().run`, call `usePlanningRowMenu(menuRef)` with a menu ref, confirm `showFor` reaches the menu's `show`, `scope.stop()`, and `isOpenFor` and `showFor` no longer reach it (the registration is null). Expect it to fail on the old code because `onBeforeUnmount` has no instance there.
- [x] **Step 2:** `usePlanningRowMenu.js:125`: `onBeforeUnmount` becomes `onScopeDispose` (body unchanged). `register` is only called from line 142 during setup, so no guard.
- [x] **Step 3:** `npx vitest run tests/usePlanningRowMenu.test.js tests/usePlanningRowMoves.test.js` passes. If the file's existing cases call the composable with a menu outside any scope, wrap those calls in `effectScope().run` so Vue does not warn.
- [x] **Step 4:** Commit: `refactor(web): clear the planning row menu registration with onScopeDispose`.

### Testing

- [x] **Unit** · `npx vitest run tests/useDomCleanup.test.js tests/useTimerCleanup.test.js tests/useOutline.test.js tests/usePlanningSortable.test.js tests/usePlanningRowMenu.test.js tests/KanbanColumn.test.js tests/useKeySequence.test.js tests/useTicketSearch.test.js`: all pass.
- [x] **Feature** · `grep -rn "onBeforeUnmount\|onUnmounted" src` prints nothing, and `npm run lint:js`, `npm run lint:css` and `npm run lint:types` exit 0.
- [x] **Verification** · Spec VP-1 (all 21 files) and VP-2.

##### Manual *(covers VP-1, VP-2)*

1. `grep -rn "onBeforeUnmount\|onUnmounted" src`. Expect no output.
2. `grep -L onScopeDispose src/composables/{useSprintChip,useTicketFields,useBodyEditor,useBoardScroll,useMarkdown,useEscapeClose,useSearchShortcut,useCopyFeedback,useCaretTo,useDropMenu,useLaneSortable,usePlanningSortable,usePlanningRowMenu,useOutline,useRetryButton,useEditGuard,useTicketPanel,useShortcuts,useKeySequence,useDebounce,useLivePulse}.js`. Expect no output.
3. `npx vitest run tests/useKeyListeners.test.js tests/useTimerCleanup.test.js tests/useDomCleanup.test.js`. Expect 3 files passing.
4. `npx vitest run 2>&1 | grep -iE "onScopeDispose|no active"`. Expect no output.

## Phase 3: Detached watcher scopes

### Task 6: The five shared modules

**Files:** modify `web/src/composables/useDoneWindow.js`, `useAddDocumentModal.js`, `useNewTicketModal.js`, `useBoardView.js`, `usePlanningCollapse.js`; create `web/tests/useSharedWatchers.test.js`.

- [x] **Step 1:** Write `tests/useSharedWatchers.test.js`. Each case loads fresh modules with `vi.resetModules()` and a dynamic `import`, as `useDoneWindow.test.js:9` does, and mounts consumers with `createApp` and `h`, keeping each app. A helper `consumer(use)` mounts a component that calls `use()` and returns `{ result, app }`. The side effect each watcher produces is the observable: a `localStorage.setItem` spy, or the `error` ref reset. Expect all to fail first only where the old code ran watchers at import time:
  - `useDoneWindow creates its watcher on the first call`: a fresh module, `setting` read through the first `useDoneWindow()` call, set to `'days'`, `await nextTick()`, `setItem` called once with the done key.
  - `useDoneWindow writes the setting once with two consumers`: mount two consumers, change `setting`, `await nextTick()`, `setItem` called once.
  - `useDoneWindow keeps saving after the first consumer unmounts`: mount A then B, `A.app.unmount()`, change `setting`, `setItem` called once.
  - The same three cases for `usePlanningCollapse` (`closedOpen` writes `PREFERENCES.planningClosed`; changing `choices` writes `planningCollapsed` once with two consumers) and for `useBoardView` (changing `filters.priority` writes the board view key once; the lanes watcher writes `PREFERENCES.lanes` once after `collapsed` changes with a known `meta.dir`).
  - `useNewTicketModal clears the title error when the title changes, once, with two consumers` and `keeps doing so after the first consumer unmounts`: set `error.value = 'x'`, change `form.value.title`, `await nextTick()`, `error.value` is `''` (the router is provided with `app.use(createRouter({ history: createMemoryHistory(), routes: [] }))` for this one module).
  - `useAddDocumentModal clears the error when the kind changes` and `keeps doing so after the first consumer unmounts`, the same way with `newKind` and `error`.
- [x] **Step 2:** In each module add, mirroring `useSidebar.js`: `import { effectScope, … } from 'vue'`; a module `/** @type {import('vue').EffectScope | undefined} */ let scope;`; a `wire` function holding the module's `watch` calls exactly as they are today (same sources, options and callbacks); and at the top of the exported function:

```js
if (!scope) {
  scope = effectScope(true);
  scope.run(wire);
}
```

  The module-scope `watch(...)` statements are removed (`useBoardView.js:125,168,181`, `usePlanningCollapse.js:49,65,67`, `useNewTicketModal.js:20,26`, `useAddDocumentModal.js:17`, `useDoneWindow.js:36`). `wire` is declared after the state and helper functions it reads (`save`, `saveLanes`, `readLanes`, `known`), and the two `immediate: true` watchers keep that option. `useBoardView`'s `restore()` stays at module scope: it runs before any watcher, as now. Add a one-sentence comment above `scope` in each file: the watchers are shared by every caller, so they run once, in a scope no component owns.
- [x] **Step 3:** `npx vitest run tests/useSharedWatchers.test.js` passes, and so do the unchanged existing files `tests/useBoardViewRestore.test.js`, `useBoardViewLanes.test.js`, `useBoardViewDone.test.js`, `useBoardViewPriority.test.js`, `usePlanningCollapse.test.js`, `useDoneWindow.test.js`, `usePlanningFilter.test.js`, `usePlanningRows.test.js`, `usePlanningRowMoves.test.js`, `useSprintMenu.test.js`, `useDrawerShortcuts.test.js`, `useTicketWrites.test.js` and `useSprintDetails.test.js`. If one of them changes state without ever calling the composable and expected the import-time watcher, call the composable once in its setup: that is the only edit allowed to those files.
- [x] **Step 4:** `npm run lint:types` still reports 0 errors (the `scope` typedef is the cause of any `undefined` error), `npx eslint` and `npx prettier --check` on the five files and the test exit 0.
- [x] **Step 5:** Commit: `refactor(web): run the shared watchers in a detached scope`.

### Testing

- [x] **Unit** · `npx vitest run tests/useSharedWatchers.test.js` and the thirteen existing files of Step 3: all pass.
- [x] **Feature** · `grep -c "effectScope(true)"` prints `1` for `useSidebar.js`, `useDoneWindow.js`, `useAddDocumentModal.js`, `useNewTicketModal.js`, `useBoardView.js` and `usePlanningCollapse.js`, and `grep -nE "^watch\(" src/composables/*.js` prints nothing.
- [x] **Verification** · Spec VP-3.

##### Manual *(covers VP-3)*

1. `npx vitest run tests/useSharedWatchers.test.js`. Expect 1 file passing.
2. `grep -nE "^watch\(" src/composables/*.js`. Expect no output.
3. `git diff 6858e7b --stat -- src/composables/useSidebar.js`. Expect no output.

## Phase 4: Prove the lint and the board

### Task 7: Suppressions, suite, build and the browser pass

**Files:** none expected. A step that changes a file gets its own commit.

- [x] **Step 1:** `npx eslint --prune-suppressions`, then `git diff --stat -- eslint-suppressions.json`. Expect no output: no composable has an entry. If lines changed, they are entries of fixed files and the commit is `build(web): drop the suppressions the composable cleanup cleared`.
- [x] **Step 2:** `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` exit 0, and the test counts are the baseline plus the new tests.
- [x] **Step 3:** `git diff 6858e7b --stat -- ../docs/wiki/coding` prints nothing, and `grep -rn "DEV-0100\|Task [0-9]\|Phase [0-9]" src tests` prints nothing.
- [x] **Step 4:** From the repository root: `(cd web && npm run build)`, `go build -o /tmp/diskette ./cmd/diskette`, then `/tmp/diskette serve` in the foreground (`127.0.0.1:7700`; `--port 0` takes a free port). In a headless browser with the console captured, at 1440 px: open a ticket, press Escape (the drawer closes), open it again and press Escape twice (the document closes, then the ticket); open a field's drop menu and close it with Escape, an outside click and a window resize, then press Escape once more (nothing else reacts); press `C` (one New ticket modal opens, Escape closes it), `G` then `P` (Planning opens), `/` (the search field takes focus); on Planning collapse a group and toggle Closed sprints, reload, and read both states back; on the board set a filter, a sort and collapse a lane, reload, and read them back; change the Done window in Settings and reload; scroll the board with the wheel; go board to Planning to board and press `C` (exactly one modal). At 390 px open the sidebar sheet from the toggle and close it by picking a lane. Read the console after each group.
- [x] **Step 5:** Stop the server with Ctrl+C and `git status --short`: only the intended files are changed.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: all files pass, with the baseline count plus 4 new files.
- [x] **Feature** · `npm run lint`, `npm run lint:rules` and `npm run build` exit 0, and `npm run lint:types` reports 0 errors.
- [x] **Verification** · Spec VP-4 and VP-5.

##### Manual *(covers VP-4, VP-5)*

1. In `/storage/development/lioneil/diskette/web`: `npm run lint; echo $?`. Expect `0`.
2. `npm run lint:rules && npx vitest run && npm run build`. Expect exit 0.
3. `npx eslint --prune-suppressions && git diff --stat -- eslint-suppressions.json`. Expect no output.
4. `git diff 6858e7b --stat -- ../docs/wiki/coding`. Expect no output.
5. From the repository root: `go build -o /tmp/diskette ./cmd/diskette`, `(cd web && npm run build)`, then `/tmp/diskette serve` in the foreground and open the URL it prints.
6. Run the Step 4 walk-through above. Expect each reaction as described and a console with no `effect scope`, `onScopeDispose` or `no active component instance` message.
7. Cleanup: stop the server with Ctrl+C and `git status --short` shows only the intended changes.

## User Testing Guide

*Rehearsed 2026-11-04: driven end to end in a headless browser at 1440 px and 390 px, 1 step corrected (the New ticket key is `C`).*

*Needs you: nothing.*

Setup: from `/storage/development/lioneil/diskette`, `(cd web && npm run build)`, `go build -o /tmp/diskette ./cmd/diskette`, then `/tmp/diskette serve` in the foreground and open `http://127.0.0.1:7700`. For the development server, run `go run ./cmd/diskette serve` in one terminal and `cd web && npm run dev` in another, then open `http://localhost:5173` (it proxies `/api` and `/files` to port 7700).

1. Open a ticket from the board. Press Escape. Expect the drawer to close.
2. Open a ticket, open a document inside it, press Escape twice. Expect the document to close, then the ticket.
3. Open the priority menu of a ticket and press Escape, then open it again and click elsewhere, then open it again and resize the window. Expect it to close each time and nothing else to react.
4. Press `C`, expect the New ticket modal, press Escape. Press `G` then `P`, expect Planning. Press `/`, expect the search field to take focus.
5. On Planning collapse a group and open Closed sprints, reload the page. Expect both to be as you left them.
6. On the board add a filter, change the sort, collapse a lane, reload. Expect all three kept. Change the Done window in Settings and reload. Expect it kept.
7. Go board, Planning, board, then press `C`. Expect one modal.
8. At 390 px open the sidebar sheet from the toggle and pick a lane. Expect the sheet to close.
9. Open the browser console. Expect no warning that mentions an effect scope or a lifecycle hook.
10. Stop the server with Ctrl+C.

## Confidence notes

- Audit counts against the ticket: `onBeforeUnmount` is in 18 files and 19 calls (17 in the ticket), listener files without `onScopeDispose` are 12 (as the ticket) with 11 of them also in the first set, and the shared-watcher modules are 5 as counted, holding 10 watchers. The real scope is 26 files (18 + 3 timers + 5 modules), about 1.1 times the ticket's, not a doubling. The ticket text is not edited here.
- Verified while planning: the unmount order of Vue 3.5.44 (`beforeUnmount` hooks, then `scope.stop()`, then the subtree), that no composable is called from an event handler or a plain function (spec Facts), that `useDebounce` is the only module-scope caller of a changed composable, and that `web/eslint-suppressions.json` has no entry for a composable.
- Not verified: the exact baseline test counts (Task 1 Step 1 records them), whether `useShortcutsGo.test.js` can assert "no second navigation" with its current spies, and whether `usePlanningRowMenu.test.js` already runs the composable inside a scope. The steps name the fallback for each.
- `EffectScope.stop()` stops a component's watchers before it runs the cleanups. No changed composable relies on a watcher firing during unmount, but `useTicketFields` flushes a pending step from its cleanup, and the Task 2 test for it asserts the flush still happens.
- Open question for the user: open point 1 (`useLiveUpdates` and `useToast` stay as they are). The plan proceeds without a stop function unless told otherwise.
- The sprint chip, ticket panel, Markdown and body editor composables have no unit test of their own cleanup (open point 5). Their change is the one-word swap and the browser pass covers Escape and the editor.
- The `useSharedWatchers` cases need the router for `useNewTicketModal` and a `meta.dir` for the lanes watcher; the test's helper supplies both. If a case cannot read a watcher's effect without a long set-up, the surviving-unmount case is the one to keep.
