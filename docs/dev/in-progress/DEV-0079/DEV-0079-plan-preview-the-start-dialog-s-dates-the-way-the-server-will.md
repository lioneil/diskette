# Preview the Start dialog's dates the way the server will record them

**Expected.** DEV-0052's spec, AC9, amended on 2026-11-21 by this bug: the Start dialog's dates and its "Begins in N days" count from the server's today, so the dialog shows the dates the start records. A planned sprint with no start whose end is before that today cannot start: Start is `aria-disabled`, its tooltip and the menu item's hint say "Ends before it starts", and a press opens no dialog. The Decisions' Start button paragraph adds that the board reads today from the meta endpoint's `today` and reads the meta again when Start is pressed. The spec was silent on both, so it was amended.

**Where.** `web/src/composables/useSprintActions.js` (`startReason`, `startFacts`, `start`), and the meta endpoint, which has no today: `internal/httpserver/api.go` (`meta`) and `internal/api/api.go` (`Meta`).

## Code grounding

Layers: the server's API and the web board change. The CLI and the MCP tools need nothing: `diskette sprint start` and `sprint_start` call `StartSprint` (`internal/domain/sprints.go`), which fills the start from `s.Now()` on the same machine, so they already use the server's today. The MCP tools have no meta tool.

- Modify: `internal/api/api.go` (`Meta`): gains `Today string` with the JSON key `today`, after `CanWrite`, and a line in the struct's comment: the server's date as YYYY-MM-DD, the day `StartSprint` fills an unset start with.
  - Reuse: the date format `StartSprint` writes, `s.Now().Format("2006-01-02")` (`internal/domain/sprints.go`, `StartSprint`, and the same expression in `EditSprint`'s start check). No helper exists for it; the handler writes the same expression.
  - Tests: `internal/httpserver/api_test.go` (extend), bug.
- Modify: `internal/httpserver/api.go` (`meta`): sets `Today: s.svc.Now().Format("2006-01-02")` in the `api.Meta` literal.
  - Reuse: `s.svc.Now`, the service's clock (`internal/domain/service.go`, `Service.Now`), which a test sets to a fixed time.
  - Tests: a new `TestMetaGivesTheServersToday` in `internal/httpserver/api_test.go`: with `svc.Now` set to 2026-11-03 06:00 in a zone 14 hours east of UTC, which is still Nov 2 in UTC, `/api/v1/meta` answers `"today": "2026-11-03"`, the server's own calendar day.
- Modify: `web/src/api/meta.js` (the `Meta` typedef): gains `@property {string} today - The server's date as YYYY-MM-DD, the day a sprint start fills in.`
  - Docs: JSDoc only; no wiki or README page lists the meta fields (searched `docs/wiki`, `README.md`).
- Modify: `web/src/composables/useSprintActions.js`:
  - A `today` function inside the composable: `meta.value?.today || todayISO()`, the server's date with the browser's as the fallback while the meta has none. `meta` and `loadMeta` come from `useMeta` (`web/src/composables/useMeta.js`).
  - `startReason`: after the active-sprint reason, returns `'Ends before it starts'` when the sprint has no `start`, has an `end`, and `daysBetween(today(), end) < 0`. The active-sprint reason keeps precedence. No other reason is added: the server refuses an end before a set start on every write (`internal/domain/sprints.go`, `CreateSprint` and `EditSprint`), so a sprint with both dates is never inverted.
  - `startFacts`: reads `today()` in place of `todayISO()`.
  - `start`: after the existing `if (startReason.value || busy.value) return;`, awaits `loadMeta(true)` with a `catch` that keeps the last meta (a failed fetch leaves `meta` as it was, `fetchMeta` in `useMeta.js`), then returns when `startReason.value` is set, before `ask`. Because a stale `today` can only be earlier than the server's real date, a reason can only appear after the fetch, never disappear. A second press while the fetch runs opens one dialog: `ask` settles the earlier request with false (`web/src/composables/useConfirmDialog.js`, `ask`).
  - The doc comment of `useSprintActions` and of `startFacts` say the dates count from the server's today, fetched again on a press, and that an end before it blocks the start.
  - Reuse: `todayISO`, `daysBetween` and `addDays` from `useSprintDays` (`web/src/composables/useSprintDays.js`), already destructured. The `useSprintChip` composable (`web/src/composables/useSprintChip.js`) reads its `today` again when its details open, the same rule as reading the meta again on a press.
  - Composable state: none added; `pending` stays module level. Storage: none. Icons: none.
  - Shared defaults: `useSprintActions` has two callers, `SprintGroup.vue` (`:reason="startReason"` on the Start button) and `useSprintMenu.js` (`disabled` and `hint` from `startReason`); both show any reason string already, so neither changes.
  - Tests: `web/tests/useSprintActions.test.js` (extend), bug. The `getMeta` mock returns the meta the `load` helper sets (the same `columns`) plus a `today`, so the fetch on a press keeps the done column resolved. The tests that call `start()` and then `confirm.confirm()` at once wait for the dialog's request first, since the press now fetches before it asks.
- Test: `web/tests/useSprintMenu.test.js` (extend), peripheral: the Start item is disabled with the hint "Ends before it starts" for a planned sprint with no start and an end before the meta's today.

Props, tier and composition, classes and events do not apply: no component, prop, class or event changes.

## Root cause

The dialog's preview and the block are computed in the browser, apart from the server's rules:

```js
const startReason = computed(() => {
  const other = active.value;
  return other && other.code !== toValue(sprint).code ? `Complete ${other.code} first` : '';
});
```

```js
const startFacts = (planned, scope) => {
  const today = todayISO();
  const first = planned.start || today;
  const last = planned.end || addDays(first, 13);
  const length = daysBetween(first, last) + 1;
  ...
```

`todayISO()` is the browser's local date. `StartSprint` fills an unset start with the server's local date and refuses an end before the start:

```go
start := d.Get("start")
if start == "" {
	start = s.Now().Format("2006-01-02")
	d.SetTime("start", start)
}
...
if end := d.Get("end"); end < start {
	return fail.New(fail.Validation, "end "+end+" is before start "+start, "")
}
```

So a sprint with no start and an end before today previews "Nov 2 to Oct 30" and "-2 days", and `startReason` lets the press through to a refusal. When the browser and the server are on different calendar days, the previewed start is not the one written. The meta endpoint carries no date, so the board has no way to know the server's day.

## Fix

- Server: `api.Meta` gains `Today string` with the JSON key `today`, and the `meta` handler sets it:

  ```go
  m := api.Meta{..., CanWrite: s.canWrite(r), Today: s.svc.Now().Format("2006-01-02")}
  ```

- Web, `useSprintActions.js`:

  ```js
  const { meta, loadMeta } = useMeta();
  const today = () => meta.value?.today || todayISO();

  const startReason = computed(() => {
    const planned = toValue(sprint);
    const other = active.value;
    if (other && other.code !== planned.code) return `Complete ${other.code} first`;
    if (!planned.start && planned.end && daysBetween(today(), planned.end) < 0) return 'Ends before it starts';
    return '';
  });
  ```

  `startFacts` reads `today()`. `start` fetches the meta before it asks:

  ```js
  const start = async () => {
    if (startReason.value || busy.value) return;
    await loadMeta(true).catch(() => {});
    if (startReason.value || busy.value) return;
    ...
  ```

## Verification

- [ ] Failing test first: the cases below join `web/tests/useSprintActions.test.js`, `web/tests/useSprintMenu.test.js` and `internal/httpserver/api_test.go`, and run with:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useSprintActions.test.js tests/useSprintMenu.test.js
  cd /storage/development/lioneil/diskette
  go test ./internal/httpserver/ -run TestMetaGivesTheServersToday
  ```

  - `blocks a sprint with no start whose end is before today`: the meta's `today` is `2026-11-02`, a planned sprint with no start and `end: '2026-10-30'`: `startReason` is "Ends before it starts", and `start()` opens no dialog and sends nothing. Record Failure seen.
  - `lets a sprint with no start end today`: the same with `end: '2026-11-02'`: `startReason` is empty, and the dialog's Length reads "1 day".
  - `previews the server's today`: the browser's clock at 2026-11-02 09:00 and the meta's `today` `2026-11-03`, a sprint with no dates: the Dates fact reads "Nov 3 to Nov 16" with "Set when it starts". Record Failure seen.
  - `reads the server's today again when Start is pressed`: the meta set with `today: '2026-11-02'` and the `getMeta` mock answering `today: '2026-11-03'`: the Dates fact reads "Nov 3 to Nov 16".
  - `opens no dialog when the fresh today blocks the start`: the meta set with `today: '2026-10-30'`, the mock answering `today: '2026-11-02'`, a sprint with no start and `end: '2026-10-31'`: `start()` opens no dialog, and `startReason` then reads "Ends before it starts".
  - `keeps the active sprint's reason first`: an active sprint and a planned one with no start and a past end: the reason is "Complete SPRINT-0002 first".
  - In `useSprintMenu.test.js`: the Start item for a planned sprint with no start and a past end is disabled with the hint "Ends before it starts".
  - `TestMetaGivesTheServersToday`: `/api/v1/meta` answers `today` as the service clock's own calendar day, at an instant where that day differs from UTC's. Record Failure seen.
- [ ] Repro: the ticket's steps to reproduce, run again in Chrome on a scratch project: Start on a sprint with no start and an end before today is disabled with "Ends before it starts", and with the server under a time zone on another day the dialog shows the server's today.
- [ ] Happy path still works: a sprint with no dates previews today and 13 days on with "Set when it starts" and starts with those dates; a sprint with a start ahead shows "Begins in N days"; while another sprint is active the reason reads "Complete SPRINT-0002 first".
- [ ] Regression test passes:

  ```
  cd /storage/development/lioneil/diskette
  go test ./...
  cd web
  npx vitest run
  npm run lint
  npm run lint:rules
  npm run build
  ```
