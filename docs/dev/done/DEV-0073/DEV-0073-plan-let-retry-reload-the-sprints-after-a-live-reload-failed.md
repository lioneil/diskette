# Let Retry reload the sprints after a live reload failed behind a discarded first load

**Env.** The web board, `diskette serve`, Chrome, on `main` at `f436d25`.
**Where.** `web/src/composables/useSprints.js`, `loadSprints` and the `loading` promise it shares.
**Trigger.** A live event starts a sprint reload while the Planning page's first sprint load is still running, the reload fails, and the first load's answer is then ignored because it is no longer the latest request.
**Expected.** DEV-0052's spec states it in the Design's states table (the error row: "a Retry button (`useRetryButton`) that loads the sprints and the tickets again") and in VP-4's Expectations ("the error state shows "Cannot load the sprints." with Retry, which loads again"). The code breaks a behaviour the spec states, so the fix gets regression tests and the spec stays as it is.
**First seen.** 2026-11-02, the review of the Planning page.

Every other caller of `loadSprints` is stuck the same way until the browser tab reloads: the drawer's Sprint menu, the New ticket modal, the sprint chip and the epic breadcrumbs (`useSprintChip.js`, `useNewTicketModal.js`, `useTicketBreadcrumbs.js`, `useBoardLoad.js`) all get the ignored answer back and no sprints. The fix in `useSprints.js` frees them all.

The whole-ticket review found a second race of the same kind, older than this bug, and the user added it to this ticket on 2026-11-13: a caller that awaits `reloadSprints` resumes when its own answer arrives, even when a newer request overtook it and that answer was ignored. After a sprint write, `useSprintWrites.js`'s `refresh` awaits `reloadSprints()` while the live event's debounced reload (`useLiveUpdates.js`, `reloadSprintList`, 150 ms after the event) can overtake it. Saving the Plan a sprint dialog or confirming Start can then resume before the sprint is in the list, so focus does not reach its group (DEV-0052 AC7 says Save "moves focus to it"), and the edit dialog's `takeTheirs` (`useSprintDialog.js`) can read the old hash, so the next Save conflicts again. The code breaks a criterion the spec states (AC7), so the fix gets regression tests and the spec stays as it is.

## Steps to reproduce

The race needs the first sprint load to be slow and the reload to fail, so a small proxy in front of `diskette serve` holds the first `GET /api/v1/sprints` and answers the second with 503. It prints a line for every sprints request.

1. Make a scratch project: `rm -rf /tmp/diskette-retry && mkdir /tmp/diskette-retry && cd /tmp/diskette-retry && git init -q && diskette init --key DEV --name "Retry race" && diskette sprint new One && diskette sprint new Two && diskette sprint new Three`.
2. Serve it in the foreground with the installed `diskette` (built from `main` before this fix): `cd /tmp/diskette-retry && diskette serve --port 7760`.
3. In a second terminal, start the proxy in the foreground: `python3 -I /storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0073/progress/slow-sprints-proxy.py 7759 7760 15`.
4. Open http://localhost:7759/planning in Chrome. The skeleton shows, and the proxy prints `sprints request 1: held 15 s, then forwarded`.
5. Within the 15 s, in a third terminal: `cd /tmp/diskette-retry && diskette sprint edit SPRINT-0003 --name "x"`. The page keeps its skeleton: Chrome sends the live reload's request only once the held first request has answered.
6. When the 15 s are up, the proxy prints `sprints request 1: answered 200` and `sprints request 2: answered 503` together, and the page shows the 503 illustration, "Cannot load the sprints." and Retry. Press Retry.
7. **Observed (broken):** the page stays in the error state and the proxy prints no `sprints request 3` line.
8. **Expected (fixed):** the proxy prints `sprints request 3: forwarded`, and the page shows One, Two and x.

Reproduced 2026-11-13 with the installed `diskette` and a 4 s hold: request 1 was held and answered 200, request 2 answered 503, the page showed "Cannot load the sprints.", and after Retry the page stayed in the error state with no third sprints request in the proxy's log.

## Code grounding

- Modify: `web/src/composables/useSprints.js`: `loadSprints` joins the shared `loading` promise only once the sprints are loaded or while its request is still the latest; otherwise it sends a new request. A new `loadingRequest` keeps the request number of `loading`. The module comment and the `loadSprints` JSDoc say a load a newer request overtook is tried again.
- Test: `web/tests/useSprints.test.js`: three new cases, two that fail before the fix and one that pins the load-once behaviour.
- Test: `web/tests/usePlanning.test.js`: one new case, the page recovers on Retry.
- Review fix wave, Modify: `web/src/composables/useSprints.js`: `fetchSprints` clears `loading` only for the load it holds; `loadSprints` and `reloadSprints` resolve once the newest request has answered, through a new `newest` promise and an `untilNewest` helper; `reloadSprints` sends through `fetchSprints`.
- Review fix wave, Test: `web/tests/useSprints.test.js`: three new cases; `web/tests/useSprintWrites.test.js`: one new case at the write's entry point.

Approach and confidence: high. `loadSprints` already numbers its requests against `latest`, the counter `reloadSprints` shares (`useSprints.js`, `fetchSprints` and `reloadSprints`), so the guard compares the number it already has. Rejected: clearing `loading` when `fetchSprints` ignores an answer, which the ticket suggested, because a Retry pressed while the overtaken first load is still running joins that load, waits for an answer that is then ignored, and sends nothing. Rejected: making `usePlanning.reload` call `reloadSprints` when nothing is loaded, because the other callers of `loadSprints` would stay stuck.

## Root cause

`loadSprints` returns the shared `loading` promise whenever it is set. `fetchSprints` clears it only on a failure. When a reload overtakes the first load, the first load's answer is ignored (`request !== latest`), so nothing is loaded, yet `loading` stays set to a promise that has already resolved. When the reload then fails, every later `loadSprints()`, Retry's included, returns that promise and sends nothing:

```js
const fetchSprints = async (request) => {
  try {
    const list = await listSprints();
    if (request === latest) accept(list); // ← an overtaken answer is ignored, and `loading` stays set
  } catch (e) {
    loading = null;
    error.value = e;
  }
};

const loadSprints = () => {
  if (loading) return loading; // ← returns the overtaken load: no request, nothing loaded
  const request = ++latest;
  loading = fetchSprints(request);
  return loading;
};
```

The Planning page's `reload` (`web/src/composables/usePlanning.js`, `reload`) calls `loadSprints`, so Retry ends with `isLoaded` false and `error` still set: the error state.

## Fix

`web/src/composables/useSprints.js`: keep the request number of `loading`, and join `loading` only when the sprints are loaded or while that request is still the latest:

```js
let loading = null;
// The request `loading` made. Once a newer request has overtaken it, its answer will be ignored.
let loadingRequest = 0;
let latest = 0;

const loadSprints = () => {
  if (loading && (isLoaded.value || loadingRequest === latest)) return loading;
  loadingRequest = ++latest;
  loading = fetchSprints(loadingRequest);
  return loading;
};
```

`fetchSprints` stays as it is: its `loading = null` on a failure is still what lets the next call try again while no newer request has been made. Change the module comment's last sentence to "A failed load, and one a newer request overtook, are tried again by the next call." and the `loadSprints` JSDoc's first sentence to "Loads the sprints once, and again on the next call after a failure, or after a newer request overtook the load before any load succeeded."

### Review fix wave

The whole-ticket review found that the fix lets an overtaken first load still be pending when a newer load starts, and `fetchSprints`'s `catch` clears `loading` whichever load failed. When the overtaken load fails after Retry started a new one, `loading` is cleared under the new load: the next caller sends a fourth request, Retry's answer is ignored and Retry resolves with nothing loaded; and when the overtaken load fails after a newer one loaded the list, the next `loadSprints` sends a request it does not need. The `catch` clears `loading` only for its own request:

```js
} catch (e) {
  if (request === loadingRequest) loading = null;
  error.value = e;
}
```

A request's number equals `loadingRequest` only when `loadSprints` sent it, so `reloadSprints` can send through `fetchSprints` too and keep its own behaviour (the list stays on a failure, the failure is kept in `error`).

The race the user added: every caller waits for the newest request, so the list it reads afterwards is the newest one. A `newest` promise holds the answer of the newest request, and `untilNewest` follows it:

```js
// The newest request's answer. A caller waits for it, so the list it reads afterwards is the newest one.
let newest = Promise.resolve();

// Waits for an answer, then for the answer of each request sent while it waited.
const untilNewest = async (answer) => {
  await answer;
  if (answer !== newest) await untilNewest(newest);
};

const loadSprints = () => {
  if (loading && (isLoaded.value || loadingRequest === latest)) return loading;
  loadingRequest = ++latest;
  newest = fetchSprints(loadingRequest);
  loading = untilNewest(newest);
  return loading;
};

const reloadSprints = () => {
  newest = fetchSprints(++latest);
  return untilNewest(newest);
};
```

Give `untilNewest` a JSDoc block with `@param` and `@returns` the way `accept` has one, and update `reloadSprints`' JSDoc to say it resolves once the newest request has answered. Fix the module comment's last sentence to "A failed load, and one a newer request overtook before any load succeeded, are tried again by the next call."

## Verification

- [x] Failing tests first: `cd web && npx vitest run tests/useSprints.test.js tests/usePlanning.test.js` fails at the call-count and state assertions before the fix. The new cases:
  - `useSprints.test.js`, "sends a new request when a reload overtook the first load and failed": `listSprints` returns a held promise for the first call; `const first = loadSprints()`; the next call rejects with `new Error('down')` and `await reloadSprints()`; resolve the held promise with `[{ code: 'OLD', state: 'planned' }]` and `await first`; the next call resolves `[{ code: 'S1', state: 'planned' }]`; `await loadSprints()`. Expect `listSprints` called 3 times, `isLoaded.value` true and the codes `['S1']`.
  - `useSprints.test.js`, "sends a new request when asked while an overtaken first load is still running": the same start up to the rejected reload; the next call resolves `[{ code: 'S1', state: 'planned' }]`; `const retry = loadSprints()`; then resolve the held promise with `[{ code: 'OLD', state: 'planned' }]` and `await Promise.all([first, retry])`. Expect `listSprints` called 3 times and the codes `['S1']`.
  - `useSprints.test.js`, "sends no request for a load once a load has given the list, after a reload": `listSprints` resolves `[{ code: 'S1', state: 'planned' }]`; `await loadSprints()`, `await reloadSprints()`, `await loadSprints()`. Expect `listSprints` called 2 times. This one passes before the fix too; it pins that the fix keeps the list loaded once.
  - `usePlanning.test.js`, "recovers on Retry after a live reload overtook the first load and failed": the first `listSprints` call returns a held promise; `const page = await mount()`; take `useSprints` from `await import('@/composables/useSprints.js')` (the same module copy `mount` loaded); the next call rejects with `new Error('down')` and `await useSprints().reloadSprints()`; resolve the held promise with `[{ code: 'SPRINT-0001', state: 'planned' }]`; `await settle()`; expect `page.state.value` to be `'error'`; the next call resolves `[{ code: 'SPRINT-0001', state: 'planned' }]`; `await page.reload()`, `await settle()`; expect `'ready'`.
- [x] Review fix wave, failing tests first: `cd web && npx vitest run tests/useSprints.test.js tests/useSprintWrites.test.js` fails at the assertions below on `4f206a7`. Hold a request with `new Promise((resolve, reject) => { ... })` the way the existing held-promise test does, keeping `reject` where a case needs it. Flush between answers with `await new Promise((resolve) => setTimeout(resolve))` so an ignored answer has resumed its caller before the next answer arrives.
  - `useSprints.test.js`, "joins the newer load when an overtaken first load fails after it started": the first call held (keep its `reject`); `const first = loadSprints()`; the second call rejects with `new Error('down')` and `await reloadSprints()`; the third call held; `const retry = loadSprints()`; reject the first with `new Error('late')` and flush (awaiting `first` here would wait for the held third request once the fix makes `first` follow the newest request); `const other = loadSprints()`; expect `listSprints` called 3 times; resolve the third with `[{ code: 'S1', state: 'planned' }]`; `await Promise.all([first, retry, other])`; expect `isLoaded.value` true and the codes `['S1']`. On `4f206a7` `other` sends a fourth request.
  - `useSprints.test.js`, "sends no request for a load when an overtaken first load fails after a newer load gave the list": the first call held (keep its `reject`); `const first = loadSprints()`; the second call rejects and `await reloadSprints()`; the third call resolves `[{ code: 'S1', state: 'planned' }]` and `await loadSprints()`; reject the first and `await first`; `await loadSprints()`. Expect `listSprints` called 3 times. On `4f206a7` it is called 4 times.
  - `useSprints.test.js`, "resolves a reload once a newer request has answered": the first call held, the second call held; `let read = null; const reload = reloadSprints().then(() => { read = sprints.value.map((sprint) => sprint.code); });`; `const newer = reloadSprints();`; resolve the first with `[{ code: 'OLD', state: 'planned' }]`; flush; resolve the second with `[{ code: 'NEW', state: 'planned' }]`; `await Promise.all([reload, newer])`. Expect `read` to equal `['NEW']`. On `4f206a7` it is `[]`: the first reload resumed on its ignored answer.
  - `useSprintWrites.test.js`, "plans a sprint and resolves once the newest list holds it, when a live reload overtook its own": `api.createSprint` resolves `{ code: 'SPRINT-0004' }`; after `load()`, set `api.listSprints` so its first call is held and its second is held; take `useSprints` from `await import('@/composables/useSprints.js')` (the same module copy `load` imported); `const planned = writes.plan({ name: 'Next' }).then(() => sprints.value.map((sprint) => sprint.code))`; flush; `useSprints().reloadSprints()` (the live reload); resolve the first with `[]`; flush; resolve the second with `[{ code: 'SPRINT-0004', state: 'planned' }]`. Expect `await planned` to equal `['SPRINT-0004']`. On `4f206a7` it is `[]`.
- [x] Regression tests pass: `cd web && npx vitest run tests/useSprints.test.js tests/usePlanning.test.js tests/useSprintWrites.test.js` passes after the fix.
- [x] Happy path still works: `cd web && npm test`, `npm run lint` and `npm run build` pass, and `go build ./cmd/diskette` passes.
- [x] Repro, at the user's Review, in Chrome, on a scratch project (driven by an agent on 2026-11-13; DEV-0052 VP-4, the error state's Retry: pass; DEV-0052 AC7, focus after a write while a live reload overtakes it: pass by `useSprintWrites.test.js`):

  *Rehearsed 2026-11-13: driven once, 2 steps corrected and re-driven (step 6 said the failed reload shows the error during the hold, and Chrome sends that request only after the held one answers; a step that pressed Retry during the hold was dropped, since Chrome cannot set it up).*
  *Needs you: nothing; every step runs in a shell and in Chrome. A Retry pressed while the first request is still held cannot be set up in Chrome, which holds the live reload's request behind it; the test "sends a new request when asked while an overtaken first load is still running" covers that case.*

  1. Build the board and the binary from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette-retry-bin ./cmd/diskette`.
  2. Make the scratch project and copy the proxy into it: `rm -rf /tmp/diskette-retry && mkdir /tmp/diskette-retry && cp "/storage/development/lioneil/diskette/$(cd /storage/development/lioneil/diskette && /tmp/diskette-retry-bin find DEV-0073 | cut -f2 | xargs dirname)/progress/slow-sprints-proxy.py" /tmp/diskette-retry/ && cd /tmp/diskette-retry && git init -q && /tmp/diskette-retry-bin init --key DEV --name "Retry race" && /tmp/diskette-retry-bin sprint new One && /tmp/diskette-retry-bin sprint new Two && /tmp/diskette-retry-bin sprint new Three`.
  3. Serve it in the foreground: `cd /tmp/diskette-retry && /tmp/diskette-retry-bin serve --port 7760`.
  4. In a second terminal, start the proxy in the foreground: `python3 -I /tmp/diskette-retry/slow-sprints-proxy.py 7759 7760 15`.
  5. Open http://localhost:7759/planning in Chrome. The skeleton shows, and the proxy prints `sprints request 1: held 15 s, then forwarded`.
  6. Within the 15 s, in a third terminal: `cd /tmp/diskette-retry && /tmp/diskette-retry-bin sprint edit SPRINT-0003 --name "x"`. The page keeps its skeleton: Chrome sends the live reload's request only once the held first request has answered.
  7. When the 15 s are up, the proxy prints `sprints request 1: answered 200` and `sprints request 2: answered 503` together, and the page shows the 503 illustration, "Cannot load the sprints." and Retry. Press Retry. The proxy prints `sprints request 3: forwarded`, and the page shows the sprints One, Two and x.
  8. Stop the proxy and the server with Ctrl+C, then `rm -rf /tmp/diskette-retry /tmp/diskette-retry-bin`.

## Noticed, unchanged

- DEV-0052's VP-4 names AC11 as the criterion it covers, and AC11 states only the empty state: the loading and error states and Retry are stated in the Design and in VP-4 alone.
- A failed answer to an overtaken request still sets `error` (`fetchSprints` and `reloadSprints`, the `catch`), even after a newer request has loaded the sprints. The Planning page shows the error state only while nothing is loaded, and no other caller reads `error`, so nothing shows it.

## Evidence

2026-11-13:

- Failure seen: useSprints.test.js, sends a new request when a reload overtook the first load and failed: expected "vi.fn()" to be called 3 times, but got 2 times.
- Failure seen: useSprints.test.js, sends a new request when asked while an overtaken first load is still running: expected "vi.fn()" to be called 3 times, but got 2 times.
- Failure seen: usePlanning.test.js, recovers on Retry after a live reload overtook the first load and failed: expected 'error' to be 'ready'.
- The whole-ticket review (Opus) found one Important defect (a failed overtaken load cleared a newer `loading`) and a pre-existing race (an awaited reload resumed on an ignored answer), which the user added to this ticket. Fixed in `d012658`, each test first:
  - Failure seen: useSprints.test.js, joins the newer load when an overtaken first load fails after it started: expected "vi.fn()" to be called 3 times, but got 4 times.
  - Failure seen: useSprints.test.js, sends no request for a load when an overtaken first load fails after a newer load gave the list: expected "vi.fn()" to be called 3 times, but got 4 times.
  - Failure seen: useSprints.test.js, resolves a reload once a newer request has answered: expected [] to deeply equal [ 'NEW' ].
  - Failure seen: useSprintWrites.test.js, plans a sprint and resolves once the newest list holds it, when a live reload overtook its own: expected [] to deeply equal [ 'SPRINT-0004' ].
- Fresh run at `d012658`: the three regression files 23 tests passed; `npm test` 131 files, 1129 tests passed; `npm run lint` exit 0; `npm run build` exit 0 (124 KB gzipped); `go build ./cmd/diskette` exit 0; `diskette check` no problems.
- Rehearsal re-drive of steps 5 to 7 on this branch's build: proxy log `18:33:13 sprints request 1: held 15 s, then forwarded`, `18:33:28 sprints request 1: answered 200`, `18:33:28 sprints request 2: answered 503`, `18:33:37 sprints request 3: forwarded` (after Retry); the page showed One, Two and x.
